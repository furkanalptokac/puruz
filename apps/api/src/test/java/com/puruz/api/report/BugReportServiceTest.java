package com.puruz.api.report;

import com.puruz.api.auth.User;
import com.puruz.api.auth.UserRepository;
import com.puruz.api.common.ForbiddenException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.PageResponse;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.image.ImageStorage;
import com.puruz.api.storage.VerifiedStorage;
import com.puruz.api.image.StoredImageRepository;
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
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BugReportServiceTest {

    @Mock
    private BugReportRepository bugReportRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ImageStorage storage;

    @Mock
    private RecordingRepository recordings;

    @Mock
    private VerifiedStorage files;

    @Mock
    private StoredImageRepository images;

    @Mock
    private ReportActivityRepository activities;

    private BugReportService bugReportService;

    @BeforeEach
    void setUp() {
        ProjectService projectService = new ProjectService(projectRepository, userRepository);
        bugReportService = new BugReportService(bugReportRepository, projectService, images, storage, recordings, activities, files);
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
    void recordingChecksOwnershipAndReportScopeBeforeReadingAnyBytes() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> bugReportService.getRecording(ownerId, projectId, reportId))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(recordings, files);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(sampleProject(null)));
        assertThatThrownBy(() -> bugReportService.getRecording(ownerId, projectId, reportId))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(recordings).findForProject(projectId, reportId);
        verifyNoInteractions(files);
    }

    @Test
    void screenshotChecksOwnershipBeforeReadingAnyBytes() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bugReportService.getScreenshot(ownerId, projectId, UUID.randomUUID()))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(images, storage);
    }

    @Test
    void screenshotLookupIsScopedToTheOwnedProject() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(sampleProject(null)));
        when(images.findScreenshot(projectId, reportId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bugReportService.getScreenshot(ownerId, projectId, reportId))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(images).findScreenshot(projectId, reportId);
    }

    @Test
    void searchValidatesOwnershipAndBoundsBeforeQuerying() {
        UUID owner = UUID.randomUUID();
        UUID project = UUID.randomUUID();
        assertThatThrownBy(() -> bugReportService.listReports(owner, project, null, null, "login", 0, 20))
                .isInstanceOf(ResourceNotFoundException.class);
        when(projectRepository.findByIdAndOwnerId(project, owner)).thenReturn(Optional.of(sampleProject(null)));
        assertThatThrownBy(() -> bugReportService.listReports(owner, project, null, null, "a".repeat(201), 0, 20))
                .isInstanceOf(com.puruz.api.common.BadRequestException.class);
        verifyNoInteractions(bugReportRepository);
    }

    @Test
    void listReports_clampsNegativePageAndOversizedPageSize() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        Project project = sampleProject(null);
        ReflectionTestUtils.setField(project, "id", projectId);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(bugReportRepository.search(eq(projectId), eq(null), eq(java.util.EnumSet.allOf(ReportSeverity.class)), eq(""), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));

        PageResponse<BugReportResponse> response = bugReportService.listReports(ownerId, projectId, null, null, "  ", -5, 500);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(bugReportRepository).search(eq(projectId), eq(null), eq(java.util.EnumSet.allOf(ReportSeverity.class)), eq(""), pageableCaptor.capture());

        assertThat(pageableCaptor.getValue().getPageNumber()).isEqualTo(0);
        assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(100);
        assertThat(response.items()).isEmpty();
    }

    @Test
    void privateActivityRequiresOwnershipAndTheMatchingReport() {
        UUID owner = UUID.randomUUID();
        UUID project = UUID.randomUUID();
        UUID report = UUID.randomUUID();
        assertThatThrownBy(() -> bugReportService.activity(owner, project, report, 0, 10))
                .isInstanceOf(ResourceNotFoundException.class);
        when(projectRepository.findByIdAndOwnerId(project, owner)).thenReturn(Optional.of(sampleProject(null)));
        assertThatThrownBy(() -> bugReportService.addComment(owner, project, report, "Internal"))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(activities);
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
                null, null
        );
        ReflectionTestUtils.setField(report, "id", reportId);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(bugReportRepository.findForUpdate(reportId, projectId)).thenReturn(Optional.of(report));
        when(bugReportRepository.saveAndFlush(any(BugReport.class))).thenAnswer(inv -> inv.getArgument(0));

        BugReportResponse updated = bugReportService.updateStatus(ownerId, projectId, reportId, ReportStatus.RESOLVED);

        assertThat(updated.status()).isEqualTo(ReportStatus.RESOLVED);
        var event = ArgumentCaptor.forClass(ReportActivity.class);
        verify(activities).save(event.capture());
        assertThat(event.getValue().getFromStatus()).isEqualTo(ReportStatus.OPEN);
        assertThat(event.getValue().getToStatus()).isEqualTo(ReportStatus.RESOLVED);
    }

    private IngestReportRequest sampleIngestRequest() {
        return new IngestReportRequest(
                "Checkout button freezes",
                "Tapping Pay Now shows a spinner forever.",
                ReportSeverity.HIGH,
                "https://allowed-site.com/checkout",
                null,
                "user@example.com", null, null
        );
    }

    private Project sampleProject(String allowedOrigins) {
        User owner = new User("owner@puruz.dev", "hash", "Owner");
        Project project = new Project(owner, "Shop", "pk_live_123", allowedOrigins);
        ReflectionTestUtils.setField(project, "id", UUID.randomUUID());
        return project;
    }

    private BugReport ingest(Project project, Boolean consent, ReportDiagnostics diagnostics) {
        when(projectRepository.findByPublicKey("pk_app")).thenReturn(Optional.of(project));
        when(bugReportRepository.save(any(BugReport.class))).thenAnswer(invocation -> invocation.getArgument(0));
        bugReportService.ingestReport("pk_app", null, "fallback", new IngestReportRequest(
                "Checkout", "Button failed", ReportSeverity.HIGH,
                "https://user:pass@example.com/reset/private?token=value#hash", null, null, consent, diagnostics));
        var captor = ArgumentCaptor.forClass(BugReport.class);
        verify(bugReportRepository).save(captor.capture());
        return captor.getValue();
    }

    @Test
    void optOutSuppressesPageAndHeaderFallbackEvenIfExtrasWerePassed() {
        BugReport report = ingest(sampleProject(null), false, new ReportDiagnostics(null, List.of(), List.of()));
        assertThat(report.getPageUrl()).isNull();
        assertThat(report.getUserAgent()).isNull();
        assertThat(report.getDiagnostics()).isNull();
    }

    @Test
    void honorsCurrentProjectPolicyAndOnlyReturnsEventsInTheDetail() {
        Project project = sampleProject(null);
        project.updateDiagnosticSettings(true, false);
        var console = new ReportDiagnostics.ConsoleError(ReportDiagnostics.ErrorKind.EXCEPTION, "Authorization: Bearer abc", 123);
        var network = new ReportDiagnostics.NetworkError("POST", "/users/test?secret=1", 500, null, 20, 123);
        var snapshot = new ReportDiagnostics(null, List.of(console), List.of(network));
        assertThat(snapshot.forProject(sampleProject(null))).isNull();
        BugReport report = ingest(project, true, snapshot);
        assertThat(report.getPageUrl()).isEqualTo("https://example.com/reset/_");
        assertThat(BugReportResponse.summary(report).hasDiagnostics()).isTrue();
        assertThat(BugReportResponse.summary(report).diagnostics()).isNull();
        assertThat(BugReportResponse.from(report).diagnostics().consoleErrors().getFirst().message()).isEqualTo("[redacted]");
        assertThat(report.getDiagnostics().networkErrors()).isEmpty();

        project.updateDiagnosticSettings(false, true);
        assertThat(snapshot.forProject(project).networkErrors().getFirst().path()).isEqualTo("/users/_");
        assertThat(snapshot.forProject(project).consoleErrors()).isEmpty();
    }

    @Test
    void blocksSensitiveMetadataAndUnsafePageLinks() {
        assertThat(DiagnosticPrivacy.pageUrl("javascript:alert(1)")).isNull();
        assertThat(DiagnosticPrivacy.message("Failure at https://example.org/orders?x#y")).isEqualTo("Failure at [url]");
        assertThat(DiagnosticPrivacy.message("failed: someone@example.org")).isEqualTo("[redacted]");
        assertThat(DiagnosticPrivacy.path("/api/reset/abc/42%40test.io?test=1", 256)).isEqualTo("/api/reset/_/_");
    }
}
