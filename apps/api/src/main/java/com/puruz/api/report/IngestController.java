package com.puruz.api.report;

import com.puruz.api.report.BugReportDtos.IngestReportRequest;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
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

    public IngestController(BugReportService bugReportService) {
        this.bugReportService = bugReportService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IngestReportResponse ingest(
            @RequestHeader(name = "X-Puruz-Key", required = false) String publicKey,
            @RequestHeader(name = HttpHeaders.ORIGIN, required = false) String origin,
            @RequestHeader(name = HttpHeaders.USER_AGENT, required = false) String userAgent,
            @Valid @RequestBody IngestReportRequest request
    ) {
        return bugReportService.ingestReport(publicKey, origin, userAgent, request);
    }
}
