package com.puruz.api.report;

import com.puruz.api.auth.User;
import com.puruz.api.auth.UserRepository;
import com.puruz.api.common.ForbiddenException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.PageResponse;
import com.puruz.api.project.Project;
import com.puruz.api.project.ProjectRepository;
import com.puruz.api.project.ProjectService;
import com.puruz.api.report.BugReportDtos.BugReportResponse;
import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BugReportServiceTest {

    @Mock
    private BugReportRepository bugReportRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private UserRepository userRepository;

    private BugReportService bugReportService;

    @BeforeEach
    void setUp() {
        ProjectService projectService = new ProjectService(projectRepository, userRepository);
        bugReportService = new BugReportService(bugReportRepository, projectService);
    }

    @Test
    void ingestReport_throwsUnauthorizedWhenApiKeyIsMissing() {
        IngestReportRequest request = sampleIngestRequest();

        assertThatThrownBy(() -> bugReportService.ingestReport("   ", null, "Mozilla/5.0", request))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessageContaining("X-Puruz-Key");
    }

    @Test
    void ingestReport_throwsUnauthorizedWhenApiKeyIsUnknown() {
        when(projectRepository.findByPublicKey("pk_invalid")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bugReportService.ingestReport("pk_invalid", null, "Mozilla/5.0", sampleIngestRequest()))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void ingestReport_throwsForbiddenWhenOriginIsNotAllowed() {
        Project project = sampleProject("https://allowed-site.com, https://app.allowed-site.com");
        when(projectRepository.findByPublicKey("pk_live_123")).thenReturn(Optional.of(project));

        assertThatThrownBy(() -> bugReportService.ingestReport(
                "pk_live_123",
                "https://evil-site.com",
                "Mozilla/5.0",
                sampleIngestRequest()
        )).isInstanceOf(ForbiddenException.class);
    }

    @Test
    void ingestReport_savesReportWithFallbackUserAgentWhenValid() {
        Project project = sampleProject("https://allowed-site.com");
        when(projectRepository.findByPublicKey("pk_live_123")).thenReturn(Optional.of(project));
        when(bugReportRepository.save(any(BugReport.class))).thenAnswer(invocation -> {
            BugReport report = invocation.getArgument(0);
            ReflectionTestUtils.setField(report, "id", UUID.randomUUID());
            ReflectionTestUtils.setField(report, "createdAt", Instant.now());
            return report;
        });

        IngestReportResponse response = bugReportService.ingestReport(
                "pk_live_123",
                "https://allowed-site.com",
                "Safari/17.0",
                sampleIngestRequest()
        );

        ArgumentCaptor<BugReport> captor = ArgumentCaptor.forClass(BugReport.class);
        verify(bugReportRepository).save(captor.capture());

        assertThat(captor.getValue().getUserAgent()).isEqualTo("Safari/17.0");
        assertThat(captor.getValue().getStatus()).isEqualTo(ReportStatus.OPEN);
        assertThat(response.id()).isNotNull();
        assertThat(response.status()).isEqualTo(ReportStatus.OPEN);
    }

    @Test
    void listReports_clampsNegativePageAndOversizedPageSize() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        Project project = sampleProject(null);
        ReflectionTestUtils.setField(project, "id", projectId);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(bugReportRepository.findAllByProjectIdOrderByCreatedAtDesc(eq(projectId), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        PageResponse<BugReportResponse> response = bugReportService.listReports(ownerId, projectId, null, -5, 500);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(bugReportRepository).findAllByProjectIdOrderByCreatedAtDesc(eq(projectId), pageableCaptor.capture());

        assertThat(pageableCaptor.getValue().getPageNumber()).isEqualTo(0);
        assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(100);
        assertThat(response.items()).isEmpty();
    }

    @Test
    void updateStatus_changesReportStatusForOwnedProject() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        Project project = sampleProject(null);
        ReflectionTestUtils.setField(project, "id", projectId);

        BugReport report = new BugReport(
                project,
                "Button frozen",
                "Cannot click submit on checkout",
                ReportSeverity.HIGH,
                "https://shop.com/checkout",
                "Chrome",
                null
        );
        ReflectionTestUtils.setField(report, "id", reportId);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(bugReportRepository.findByIdAndProjectId(reportId, projectId)).thenReturn(Optional.of(report));
        when(bugReportRepository.save(any(BugReport.class))).thenAnswer(inv -> inv.getArgument(0));

        BugReportResponse updated = bugReportService.updateStatus(ownerId, projectId, reportId, ReportStatus.RESOLVED);

        assertThat(updated.status()).isEqualTo(ReportStatus.RESOLVED);
    }

    private IngestReportRequest sampleIngestRequest() {
        return new IngestReportRequest(
                "Checkout button freezes",
                "Tapping Pay Now shows a spinner forever.",
                ReportSeverity.HIGH,
                "https://allowed-site.com/checkout",
                null,
                "user@example.com"
        );
    }

    private Project sampleProject(String allowedOrigins) {
        User owner = new User("owner@puruz.dev", "hash", "Owner");
        Project project = new Project(owner, "Shop", "pk_live_123", allowedOrigins);
        ReflectionTestUtils.setField(project, "id", UUID.randomUUID());
        return project;
    }
}
