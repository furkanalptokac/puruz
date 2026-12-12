package com.puruz.api.report;

import com.puruz.api.auth.AuthenticatedUser;
import com.puruz.api.auth.JwtAuthenticationFilter;
import com.puruz.api.auth.JwtService;
import com.puruz.api.auth.SecurityConfig;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.GlobalExceptionHandler;
import com.puruz.api.common.PageResponse;
import com.puruz.api.common.RateLimitExceededException;
import com.puruz.api.report.BugReportDtos.BugReportResponse;
import com.puruz.api.report.BugReportDtos.IngestReportResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {IngestController.class, BugReportController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, GlobalExceptionHandler.class})
class BugReportWebTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BugReportService bugReportService;

    @MockitoBean
    private IngestRateLimiter ingestRateLimiter;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void ingest_isPublicAndReturns201Created() throws Exception {
        UUID reportId = UUID.randomUUID();
        when(bugReportService.ingestReport(eq("pk_test_123"), any(), any(), any()))
                .thenReturn(new IngestReportResponse(reportId, ReportStatus.OPEN, Instant.now()));

        String payload = """
                {
                  "title": "Login modal crashes on Safari",
                  "description": "Clicking submit freezes the entire tab.",
                  "severity": "HIGH"
                }
                """;

        mockMvc.perform(post("/api/v1/ingest")
                        .header("X-Puruz-Key", "pk_test_123")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(reportId.toString()))
                .andExpect(jsonPath("$.status").value("OPEN"));
    }

    @Test
    void ingest_returns400WithFieldErrorsWhenPayloadIsInvalid() throws Exception {
        String invalidPayload = """
                {
                  "title": "",
                  "description": "ok"
                }
                """;

        mockMvc.perform(post("/api/v1/ingest")
                        .header("X-Puruz-Key", "pk_test_123")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation Error"))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldCodes.title").value("NotBlank"))
                .andExpect(jsonPath("$.fieldCodes.description").value("Size"))
                .andExpect(jsonPath("$.fieldErrors.title").exists())
                .andExpect(jsonPath("$.fieldErrors.description").exists());
    }

    @Test
    void listReports_returns401WhenJwtIsMissing() throws Exception {
        UUID projectId = UUID.randomUUID();

        mockMvc.perform(get("/api/v1/projects/{projectId}/reports", projectId))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("Unauthorized"));
    }

    @Test
    void listReports_returnsPaginatedResponseWhenJwtIsValid() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();

        when(jwtService.parseToken("valid-token"))
                .thenReturn(Optional.of(new AuthenticatedUser(userId, "dev@puruz.dev")));

        BugReportResponse item = new BugReportResponse(
                reportId,
                projectId,
                "Checkout freeze",
                "Spinner never stops",
                ReportStatus.OPEN,
                ReportSeverity.HIGH,
                "https://shop.example.com/checkout",
                "Chrome",
                "buyer@example.com",
                Instant.now(),
                Instant.now()
        );
        when(bugReportService.listReports(userId, projectId, ReportStatus.OPEN, 0, 20))
                .thenReturn(new PageResponse<>(List.of(item), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/projects/{projectId}/reports", projectId)
                        .param("status", "OPEN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(reportId.toString()))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.page").value(0));
    }

    @Test
    void deleteReport_returns204NoContentWhenAuthorized() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();

        when(jwtService.parseToken("valid-token"))
                .thenReturn(Optional.of(new AuthenticatedUser(userId, "dev@puruz.dev")));

        mockMvc.perform(delete("/api/v1/projects/{projectId}/reports/{reportId}", projectId, reportId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isNoContent());

        verify(bugReportService).deleteReport(userId, projectId, reportId);
    }

    @Test
    void ingest_returns429WithRetryAfterWhenRateLimitExceeded() throws Exception {
        doThrow(new RateLimitExceededException(ErrorCode.INGEST_LIMIT, 42))
                .when(ingestRateLimiter).checkAllowed(any(), eq("pk_test_123"));

        String payload = """
                {
                  "title": "Rapid click spam",
                  "description": "Submitting too fast from the same client.",
                  "severity": "LOW"
                }
                """;

        mockMvc.perform(post("/api/v1/ingest")
                        .header("X-Puruz-Key", "pk_test_123")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("INGEST_LIMIT"))
                .andExpect(jsonPath("$.retryAfterSeconds").value(42))
                .andExpect(header().string(HttpHeaders.RETRY_AFTER, "42"))
                .andExpect(jsonPath("$.title").value("Too Many Requests"));
    }
}
