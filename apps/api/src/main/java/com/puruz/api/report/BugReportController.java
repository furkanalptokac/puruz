package com.puruz.api.report;

import com.puruz.api.auth.AuthenticatedUser;
import com.puruz.api.common.PageResponse;
import com.puruz.api.report.BugReportDtos.ActivityResponse;
import com.puruz.api.report.BugReportDtos.BugReportResponse;
import com.puruz.api.report.BugReportDtos.UpdateReportStatusRequest;
import com.puruz.api.report.BugReportDtos.AddCommentRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/reports")
public class BugReportController {

    private final BugReportService bugReportService;

    public BugReportController(BugReportService bugReportService) {
        this.bugReportService = bugReportService;
    }

    @GetMapping
    public PageResponse<BugReportResponse> listReports(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(required = false) Set<ReportSeverity> severity,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return bugReportService.listReports(currentUser.id(), projectId, status, severity, q, page, size);
    }

    @GetMapping("/{reportId}")
    public BugReportResponse getReport(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId
    ) {
        return bugReportService.getReport(currentUser.id(), projectId, reportId);
    }

    @GetMapping("/{reportId}/activity")
    public PageResponse<ActivityResponse> activity(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return bugReportService.activity(currentUser.id(), projectId, reportId, page, size);
    }

    @PostMapping("/{reportId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityResponse addComment(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId,
            @Valid @RequestBody AddCommentRequest request
    ) {
        return bugReportService.addComment(currentUser.id(), projectId, reportId, request.body());
    }

    @GetMapping("/{reportId}/recording")
    public ResponseEntity<byte[]> getRecording(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId
    ) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType("video/webm"))
                .body(bugReportService.getRecording(currentUser.id(), projectId, reportId));
    }

    @GetMapping("/{reportId}/screenshot")
    public ResponseEntity<byte[]> getScreenshot(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId
    ) {
        Screenshot screenshot = bugReportService.getScreenshot(currentUser.id(), projectId, reportId);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(screenshot.mediaType()))
                .body(screenshot.content());
    }

    @PatchMapping("/{reportId}/status")
    public BugReportResponse updateStatus(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId,
            @Valid @RequestBody UpdateReportStatusRequest request
    ) {
        return bugReportService.updateStatus(currentUser.id(), projectId, reportId, request.status());
    }

    @DeleteMapping("/{reportId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReport(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @PathVariable UUID reportId
    ) {
        bugReportService.deleteReport(currentUser.id(), projectId, reportId);
    }
}
