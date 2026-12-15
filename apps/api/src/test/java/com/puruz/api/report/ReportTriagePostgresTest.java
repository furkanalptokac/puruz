package com.puruz.api.report;

import com.puruz.api.auth.User;
import com.puruz.api.project.Project;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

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
    void filtersSeverityBeforePaging() {
        Project project = project();
        UUID chosen = submit(project, ReportSeverity.CRITICAL).getId();
        submit(project, ReportSeverity.LOW);
        var hits = reports.listReports(project.getOwner().getId(), project.getId(), null,
                ReportSeverity.CRITICAL, null, 0, 1);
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
