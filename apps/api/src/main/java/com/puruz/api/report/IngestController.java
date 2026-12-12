package com.puruz.api.report;

import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/ingest")
public class IngestController {

    private final BugReportService bugReportService;
    private final IngestRateLimiter ingestRateLimiter;

    public IngestController(BugReportService bugReportService, IngestRateLimiter ingestRateLimiter) {
        this.bugReportService = bugReportService;
        this.ingestRateLimiter = ingestRateLimiter;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IngestReportResponse ingest(
            @RequestHeader(name = "X-Puruz-Key", required = false) String publicKey,
            @RequestHeader(name = HttpHeaders.ORIGIN, required = false) String origin,
            @RequestHeader(name = HttpHeaders.USER_AGENT, required = false) String userAgent,
            HttpServletRequest httpRequest,
            @Valid @RequestBody IngestReportRequest request
    ) {
        ingestRateLimiter.checkAllowed(resolveClientIp(httpRequest), publicKey);
        return bugReportService.ingestReport(publicKey, origin, userAgent, request);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
