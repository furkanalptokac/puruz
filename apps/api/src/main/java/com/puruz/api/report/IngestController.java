package com.puruz.api.report;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartHttpServletRequest;

@RestController
@RequestMapping("/api/v1/ingest")
public class IngestController {

    private final BugReportService bugReportService;
    private final IngestRateLimiter ingestRateLimiter;

    public IngestController(BugReportService bugReportService, IngestRateLimiter ingestRateLimiter) {
        this.bugReportService = bugReportService;
        this.ingestRateLimiter = ingestRateLimiter;
    }

    @PostMapping(consumes = {MediaType.APPLICATION_JSON_VALUE, "application/*+json"})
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

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public IngestReportResponse ingestWithAttachment(
            @RequestHeader(name = "X-Puruz-Key", required = false) String publicKey,
            @RequestHeader(name = HttpHeaders.ORIGIN, required = false) String origin,
            @RequestHeader(name = HttpHeaders.USER_AGENT, required = false) String userAgent,
            MultipartHttpServletRequest httpRequest,
            @Valid @RequestPart("report") IngestReportRequest request
    ) {
        ingestRateLimiter.checkAllowed(resolveClientIp(httpRequest), publicKey);
        boolean recording = httpRequest.getFile("recording") != null;
        String field = recording ? "recording" : "screenshot";
        var files = httpRequest.getFiles(field);
        if (files.size() != 1 || httpRequest.getFiles("report").size() > 1
                || httpRequest.getFileMap().keySet().stream().anyMatch(key ->
                        !key.equals("report") && !key.equals(field))) {
            throw new BadRequestException(recording ? ErrorCode.INVALID_RECORDING : ErrorCode.INVALID_SCREENSHOT);
        }
        return bugReportService.ingestReport(publicKey, origin, userAgent, request, files.getFirst());
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
