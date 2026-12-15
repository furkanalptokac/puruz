package com.puruz.api.report;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.PageResponse;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.image.ImageStorage;
import com.puruz.api.image.StoredImage;
import com.puruz.api.image.StoredImageRepository;
import com.puruz.api.project.Project;
import com.puruz.api.project.ProjectService;
import com.puruz.api.storage.VerifiedStorage;
import com.puruz.api.report.BugReportDtos.ActivityResponse;
import com.puruz.api.report.BugReportDtos.BugReportResponse;
import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

@Service
public class BugReportService {

    private static final int MAX_PAGE_SIZE = 100;

    private final BugReportRepository bugReportRepository;
    private final ProjectService projectService;
    private final StoredImageRepository images;
    private final ImageStorage storage;
    private final RecordingRepository recordings;
    private final ReportActivityRepository activities;
    private final VerifiedStorage files;

    public BugReportService(
            BugReportRepository bugReportRepository,
            ProjectService projectService,
            StoredImageRepository images,
            ImageStorage storage,
            RecordingRepository recordings,
            ReportActivityRepository activities,
            VerifiedStorage files
    ) {
        this.images = images;
        this.storage = storage;
        this.recordings = recordings;
        this.activities = activities;
        this.files = files;
        this.bugReportRepository = bugReportRepository;
        this.projectService = projectService;
    }

    @Transactional
    public IngestReportResponse ingestReport(
            String publicKey,
            String requestOrigin,
            String fallbackUserAgent,
            IngestReportRequest request
    ) {
        return ingestReport(publicKey, requestOrigin, fallbackUserAgent, request, null);
    }

    @Transactional
    public IngestReportResponse ingestReport(
            String publicKey,
            String requestOrigin,
            String fallbackUserAgent,
            IngestReportRequest request,
            MultipartFile attachment
    ) {
        Project project = projectService.getWidgetProjectOrThrow(publicKey, requestOrigin);
        boolean isRecording = attachment != null && "recording".equals(attachment.getName());
        byte[] recording = isRecording ? ScreenRecording.validate(attachment) : null;
        Screenshot screenshot = attachment == null || isRecording ? null : Screenshot.validate(attachment);

        boolean include = !Boolean.FALSE.equals(request.includeDiagnostics());
        String effectiveUserAgent = cleanOptional(request.userAgent());
        // Older widgets did not provide a sharing preference.
        if (effectiveUserAgent == null && request.includeDiagnostics() == null) {
            effectiveUserAgent = truncate(cleanOptional(fallbackUserAgent), 512);
        }

        BugReport report = new BugReport(
                project,
                request.title().trim(),
                request.description().trim(),
                request.severity(),
                include ? DiagnosticPrivacy.pageUrl(cleanOptional(request.pageUrl())) : null,
                include ? DiagnosticPrivacy.userAgent(effectiveUserAgent) : null,
                cleanOptional(request.reporterEmail()),
                include && request.diagnostics() != null ? request.diagnostics().forProject(project) : null
        );

        BugReport saved = bugReportRepository.save(report);
        if (screenshot != null) {
            StoredImage image = StoredImage.screenshot(saved.getId());
            storage.write(image, screenshot.mediaType(), screenshot.content());
            images.save(image);
        }
        if (recording != null) {
            recordings.save(new ReportRecording(saved.getId(), files.write("video/webm", recording)));
        }
        return IngestReportResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public byte[] getRecording(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        var recording = recordings.findForProject(projectId, reportId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.RECORDING_NOT_FOUND));
        return files.read(recording.getFile());
    }

    @Transactional(readOnly = true)
    public Screenshot getScreenshot(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        StoredImage image = images.findScreenshot(projectId, reportId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.SCREENSHOT_NOT_FOUND));
        return new Screenshot(image.getMediaType(), storage.read(image));
    }

    @Transactional(readOnly = true)
    public PageResponse<BugReportResponse> listReports(
            UUID ownerId,
            UUID projectId,
            ReportStatus status,
            Set<ReportSeverity> severity,
            String query,
            int page,
            int size
    ) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(safePage, safeSize);

        String terms = query == null ? "" : query.strip();
        if (terms.length() > 200) {
            throw new BadRequestException(ErrorCode.SEARCH_TOO_LONG);
        }
        Set<ReportSeverity> levels = severity == null || severity.isEmpty()
                ? EnumSet.allOf(ReportSeverity.class) : severity;
        Page<BugReport> result = bugReportRepository.search(projectId, status, levels, terms, pageable);
        return PageResponse.from(result.map(BugReportResponse::summary));
    }

    @Transactional(readOnly = true)
    public BugReportResponse getReport(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findByIdAndProjectId(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.REPORT_NOT_FOUND));
        return BugReportResponse.from(report);
    }

    private Project requireReport(UUID ownerId, UUID projectId, UUID reportId) {
        Project project = projectService.getOwnedProjectOrThrow(ownerId, projectId);
        if (!bugReportRepository.existsByIdAndProjectId(reportId, projectId)) {
            throw new ResourceNotFoundException(ErrorCode.REPORT_NOT_FOUND);
        }
        return project;
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivityResponse> activity(UUID ownerId, UUID projectId, UUID reportId, int page, int size) {
        requireReport(ownerId, projectId, reportId);
        Pageable bounds = PageRequest.of(Math.max(0, page), Math.clamp(size, 1, MAX_PAGE_SIZE));
        return PageResponse.from(activities.findByReportIdOrderByCreatedAtDescIdDesc(reportId, bounds)
                .map(ActivityResponse::from));
    }

    @Transactional
    public ActivityResponse addComment(UUID ownerId, UUID projectId, UUID reportId, String body) {
        Project project = requireReport(ownerId, projectId, reportId);
        ReportActivity entry = new ReportActivity(reportId, project.getOwner(), body.strip());
        return ActivityResponse.from(activities.save(entry));
    }

    @Transactional
    public BugReportResponse updateStatus(
            UUID ownerId,
            UUID projectId,
            UUID reportId,
            ReportStatus newStatus
    ) {
        Project project = projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findForUpdate(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.REPORT_NOT_FOUND));
        if (report.getStatus() == newStatus) return BugReportResponse.from(report);

        activities.save(ReportActivity.transition(reportId, project.getOwner(), report.getStatus(), newStatus));
        report.updateStatus(newStatus);
        BugReport saved = bugReportRepository.saveAndFlush(report);
        return BugReportResponse.from(saved);
    }

    @Transactional
    public void deleteReport(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findByIdAndProjectId(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.REPORT_NOT_FOUND));
        bugReportRepository.delete(report);
    }

    private String cleanOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String truncate(String value, int maxLength) {
        if (value == null || value.length() <= maxLength) return value;
        return value.substring(0, maxLength);
    }
}
