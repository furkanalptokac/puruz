package com.puruz.api.report;

import com.puruz.api.common.ForbiddenException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.PageResponse;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.project.Project;
import com.puruz.api.project.ProjectRepository;
import com.puruz.api.project.ProjectService;
import com.puruz.api.report.BugReportDtos.BugReportResponse;
import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.UUID;

@Service
public class BugReportService {

    private static final int MAX_PAGE_SIZE = 100;

    private final BugReportRepository bugReportRepository;
    private final ProjectRepository projectRepository;
    private final ProjectService projectService;

    public BugReportService(
            BugReportRepository bugReportRepository,
            ProjectRepository projectRepository,
            ProjectService projectService
    ) {
        this.bugReportRepository = bugReportRepository;
        this.projectRepository = projectRepository;
        this.projectService = projectService;
    }

    @Transactional
    public IngestReportResponse ingestReport(
            String publicKey,
            String requestOrigin,
            String fallbackUserAgent,
            IngestReportRequest request
    ) {
        if (publicKey == null || publicKey.isBlank()) {
            throw new InvalidCredentialsException("Missing X-Puruz-Key header");
        }

        Project project = projectRepository.findByPublicKey(publicKey.trim())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid project public key"));

        verifyOriginIfConfigured(project, requestOrigin);

        String effectiveUserAgent = truncate(
                request.userAgent() != null && !request.userAgent().isBlank()
                        ? request.userAgent().trim()
                        : fallbackUserAgent,
                512
        );

        BugReport report = new BugReport(
                project,
                request.title().trim(),
                request.description().trim(),
                request.severity(),
                cleanOptional(request.pageUrl()),
                cleanOptional(effectiveUserAgent),
                cleanOptional(request.reporterEmail())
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

        return PageResponse.from(result.map(BugReportResponse::from));
    }

    @Transactional(readOnly = true)
    public BugReportResponse getReport(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findByIdAndProjectId(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Bug report not found"));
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
                .orElseThrow(() -> new ResourceNotFoundException("Bug report not found"));

        report.updateStatus(newStatus);
        BugReport saved = bugReportRepository.save(report);
        return BugReportResponse.from(saved);
    }

    @Transactional
    public void deleteReport(UUID ownerId, UUID projectId, UUID reportId) {
        projectService.getOwnedProjectOrThrow(ownerId, projectId);
        BugReport report = bugReportRepository.findByIdAndProjectId(reportId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Bug report not found"));
        bugReportRepository.delete(report);
    }

    private void verifyOriginIfConfigured(Project project, String requestOrigin) {
        String configured = project.getAllowedOrigins();
        if (configured == null || configured.isBlank() || requestOrigin == null || requestOrigin.isBlank()) {
            return;
        }
        boolean allowed = Arrays.stream(configured.split(","))
                .map(String::trim)
                .anyMatch(origin -> origin.equalsIgnoreCase(requestOrigin.trim()));
        if (!allowed) {
            throw new ForbiddenException("Origin is not allowed for this project");
        }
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
