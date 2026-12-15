package com.puruz.api.report;

import com.puruz.api.auth.User;
import com.puruz.api.project.Project;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

// Run only against a dedicated disposable PostgreSQL database. Flyway runs on startup.
@SpringBootTest(properties = "spring.datasource.url=${PURUZ_TEST_POSTGRES_URL}")
@EnabledIfEnvironmentVariable(named = "PURUZ_TEST_POSTGRES_URL", matches = "jdbc:postgresql:.*")
@Transactional
class ReportTriagePostgresTest {
    @Autowired EntityManager em;
    @Autowired BugReportService reports;

    private Project project() {
        User owner = new User(UUID.randomUUID() + "@example.com", "unused", "Test owner");
        em.persist(owner);
        Project project = new Project(owner, "Test", "pk_" + UUID.randomUUID(), null);
        em.persist(project);
        return project;
    }

    private BugReport submit(Project project, ReportSeverity severity) {
        BugReport report = new BugReport(project, "Checkout freezes", "Spinner never stops",
                severity, null, null, "private@example.org", null);
        em.persist(report);
        return report;
    }

    @Test
    void timelineShowsRealTransitionsOnlyAndPreservesNotes() {
        Project project = project();
        UUID owner = project.getOwner().getId();
        UUID id = project.getId();
        UUID report = submit(project, ReportSeverity.HIGH).getId();
        reports.updateStatus(owner, id, report, ReportStatus.OPEN);
        reports.addComment(owner, id, report, "Investigating");
        reports.updateStatus(owner, id, report, ReportStatus.IN_PROGRESS);
        reports.updateStatus(owner, id, report, ReportStatus.IN_PROGRESS);
        reports.updateStatus(owner, id, report, ReportStatus.RESOLVED);
        em.flush();
        em.clear();
        var events = reports.activity(owner, id, report, 0, 20).items();
        assertThat(events).extracting(BugReportDtos.ActivityResponse::kind)
                .containsExactly("STATUS_CHANGED", "STATUS_CHANGED", "COMMENT");
        assertThat(events.getFirst().fromStatus()).isEqualTo(ReportStatus.IN_PROGRESS);
        assertThat(events.getFirst().toStatus()).isEqualTo(ReportStatus.RESOLVED);
        assertThat(events.getLast().body()).isEqualTo("Investigating");
    }

    @Test
    void commentsArePrivatePaginatedAndRemovedWithTheReport() {
        Project project = project();
        UUID owner = project.getOwner().getId();
        UUID report = submit(project, ReportSeverity.HIGH).getId();
        var saved = reports.addComment(owner, project.getId(), report, "  internal note  ");
        assertThat(saved.author()).isEqualTo("Test owner");
        assertThat(saved.body()).isEqualTo("internal note");
        em.flush();
        em.clear();
        var page = reports.activity(owner, project.getId(), report, -1, 101);
        assertThat(page.page()).isZero();
        assertThat(page.size()).isEqualTo(100);
        assertThat(page.items().getFirst().id()).isEqualTo(saved.id());
        reports.deleteReport(owner, project.getId(), report);
        em.flush();
        em.clear();
        assertThat(em.find(ReportActivity.class, saved.id())).isNull();
    }

    @Test
    void combinesSearchAndStatusWithAnySelectedSeverity() {
        Project project = project();
        var high = submit(project, ReportSeverity.HIGH);
        var critical = submit(project, ReportSeverity.CRITICAL);
        submit(project, ReportSeverity.LOW);
        submit(project, ReportSeverity.CRITICAL).updateStatus(ReportStatus.CLOSED);
        em.persist(new BugReport(project, "Other", "Other description", ReportSeverity.HIGH,
                null, null, null, null));
        var hits = reports.listReports(project.getOwner().getId(), project.getId(), ReportStatus.OPEN,
                Set.of(ReportSeverity.HIGH, ReportSeverity.CRITICAL), "spinner", 0, 20);
        assertThat(hits.items()).extracting(BugReportDtos.BugReportResponse::id)
                .containsExactlyInAnyOrder(high.getId(), critical.getId());
    }

    @Test
    void emptySearchDoesNotDependOnPriorQueryBindings() {
        Project project = project();
        submit(project, ReportSeverity.MEDIUM);
        UUID owner = project.getOwner().getId();
        for (String query : new String[]{null, "checkout", "   ", null}) {
            assertThat(reports.listReports(owner, project.getId(), null, null, query, 0, 20).totalElements()).isOne();
        }
    }

    @Test
    void filtersSeverityBeforePaging() {
        Project project = project();
        UUID chosen = submit(project, ReportSeverity.CRITICAL).getId();
        submit(project, ReportSeverity.LOW);
        var hits = reports.listReports(project.getOwner().getId(), project.getId(), null,
                Set.of(ReportSeverity.CRITICAL), null, 0, 1);
        assertThat(hits.totalElements()).isOne();
        assertThat(hits.items().getFirst().id()).isEqualTo(chosen);
    }

    @Test
    void searchCombinesWordsAcrossFieldsAndScopesBothPageAndCount() {
        Project project = project();
        UUID owner = project.getOwner().getId();
        submit(project(), ReportSeverity.HIGH);
        submit(project, ReportSeverity.LOW);
        submit(project, ReportSeverity.HIGH);
        var hits = reports.listReports(owner, project.getId(), null, null, " spinner CHECKOUT ", 0, 1);
        assertThat(hits.items()).hasSize(1);
        assertThat(hits.totalElements()).isEqualTo(2);
        assertThat(reports.listReports(owner, project.getId(), null, null, "private", 0, 20).items()).isEmpty();
        assertThat(reports.listReports(owner, project.getId(), null, null, "checkout missing", 0, 20).items()).isEmpty();
    }
}
