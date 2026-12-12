package com.puruz.api.report;

import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.PageResponse;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.project.Project;
import com.puruz.api.project.ProjectService;
import com.puruz.api.report.BugReportDtos.BugReportResponse;
import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class BugReportService {

    private static final int MAX_PAGE_SIZE = 100;

    private final BugReportRepository bugReportRepository;
    private final ProjectService projectService;

    public BugReportService(
            BugReportRepository bugReportRepository,
            ProjectService projectService
    ) {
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
        Project project = projectService.getWidgetProjectOrThrow(publicKey, requestOrigin);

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
        return IngestReportResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<BugReportResponse> listReports(
            UUID ownerId,
            UUID projectId,
            ReportStatus status,
            int page,
            int size
    ) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<BugReport> result = (status != null)
                ? bugReportRepository.findAllByProjectIdAndStatusOrderByCreatedAtDesc(projectId, status, pageable)
                : bugReportRepository.findAllByProjectIdOrderByCreatedAtDesc(projectId, pageable);

        return PageResponse.from(result.map(BugReportResponse::summary));
    }

    @Transactional(readOnly = true)
    public BugReportResponse getReport(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findByIdAndProjectId(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.REPORT_NOT_FOUND));
        return BugReportResponse.from(report);
    }

    @Transactional
    public BugReportResponse updateStatus(
            UUID ownerId,
            UUID projectId,
            UUID reportId,
            ReportStatus newStatus
    ) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findByIdAndProjectId(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.REPORT_NOT_FOUND));

        report.updateStatus(newStatus);
        BugReport saved = bugReportRepository.save(report);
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
