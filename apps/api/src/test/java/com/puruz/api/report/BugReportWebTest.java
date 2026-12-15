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
import org.springframework.mock.web.MockMultipartFile;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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
                Instant.now(), false, false, true, null
        );
        when(bugReportService.listReports(userId, projectId, ReportStatus.OPEN,
                java.util.Set.of(ReportSeverity.HIGH, ReportSeverity.CRITICAL), "checkout spinner", 0, 20))
                .thenReturn(new PageResponse<>(List.of(item), 0, 20, 1, 1));

        mockMvc.perform(get("/api/v1/projects/{projectId}/reports", projectId)
                        .param("status", "OPEN").param("severity", "HIGH", "CRITICAL")
                        .param("q", "checkout spinner")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(reportId.toString()))
                .andExpect(jsonPath("$.items[0].hasDiagnostics").value(true))
                .andExpect(jsonPath("$.items[0].diagnostics").doesNotExist())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.page").value(0));
    }

    @Test
    void activityRequiresAuthenticationAndValidatesCommentBody() throws Exception {
        UUID owner = UUID.randomUUID();
        UUID project = UUID.randomUUID();
        UUID report = UUID.randomUUID();
        String path = "/api/v1/projects/" + project + "/reports/" + report;
        when(jwtService.parseToken("valid-token"))
                .thenReturn(Optional.of(new AuthenticatedUser(owner, "owner@example.com")));
        mockMvc.perform(get(path + "/activity").header("X-Puruz-Key", "pk_test"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post(path + "/comments").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"hello\"}")).andExpect(status().isUnauthorized());
        for (String invalid : List.of("   ", "x".repeat(2001))) {
            mockMvc.perform(post(path + "/comments").header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"" + invalid + "\"}"))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(post(path + "/comments").header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"hello\"}"))
                .andExpect(status().isCreated());
        verify(bugReportService).addComment(owner, project, report, "hello");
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

    @Test
    void acceptsDiagnosticSnapshotButDoesNotExposeItToPublicClients() throws Exception {
        UUID reportId = UUID.randomUUID();
        when(bugReportService.ingestReport(eq("pk_test"), any(), any(), any()))
                .thenReturn(new IngestReportResponse(reportId, ReportStatus.OPEN, Instant.now()));
        String payload = """
                {"title":"Checkout","description":"Payment failed","includeDiagnostics":true,
                 "diagnostics":{"device":{"browser":"Edge","os":"Windows","language":"tr-TR","viewportWidth":360},
                 "consoleErrors":[{"kind":"REJECTION","message":"Failed","timestamp":123}],
                 "networkErrors":[{"method":"GET","path":"/cart","failure":"TIMEOUT","durationMs":123,"timestamp":456}]}}
                """;
        mockMvc.perform(post("/api/v1/ingest").header("X-Puruz-Key", "pk_test")
                        .contentType(MediaType.APPLICATION_JSON).content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(reportId.toString()))
                .andExpect(jsonPath("$.diagnostics").doesNotExist());
        mockMvc.perform(get("/api/v1/projects/{projectId}/reports/{reportId}", UUID.randomUUID(), reportId)
                        .header("X-Puruz-Key", "pk_test"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void onlyReportDetailsContainIndividualDiagnosticEvents() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        when(jwtService.parseToken("valid-token"))
                .thenReturn(Optional.of(new AuthenticatedUser(userId, "dev@example.org")));
        var event = new ReportDiagnostics.NetworkError("POST", "/orders", 503, null, 123, 456);
        var diagnostics = new ReportDiagnostics(null, List.of(), List.of(event));
        when(bugReportService.getReport(userId, projectId, reportId))
                .thenReturn(new BugReportResponse(reportId, projectId, "Checkout", "Payment failed", ReportStatus.OPEN,
                        ReportSeverity.MEDIUM, null, null, null, Instant.now(), Instant.now(), false, false, true, diagnostics));
        mockMvc.perform(get("/api/v1/projects/{projectId}/reports/{reportId}", projectId, reportId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.diagnostics.networkErrors[0].status").value(503))
                .andExpect(jsonPath("$.diagnostics.networkErrors[0].outcomeValid").doesNotExist());
    }

    @Test
    void validatesNestedDiagnosticsAndCapsTheRawBody() throws Exception {
        String request = """
                {"title":"Checkout","description":"Payment failed","diagnostics":%s}
                """;
        String network = """
                {"method":"GET","path":"/checkout","status":503,"durationMs":4,"timestamp":1234}
                """;
        for (String invalid : List.of(
                "{\"device\":{\"screenWidth\":100001}}",
                "{\"device\":{\"browser\":\"<script>\"}}",
                "{\"networkErrors\":[null]}",
                "{\"networkErrors\":[" + network.replace("503", "200") + "]}",
                "{\"networkErrors\":[" + network.replace("\"status\":503", "\"status\":503,\"failure\":\"TIMEOUT\"") + "]}",
                "{\"networkErrors\":[" + (network + ",").repeat(10) + network + "]}",
                "{\"consoleErrors\":[{\"kind\":\"CONSOLE\",\"timestamp\":1,\"message\":\"" + "x".repeat(241) + "\"}]}")) {
            mockMvc.perform(post("/api/v1/ingest").contentType(MediaType.APPLICATION_JSON)
                            .content(request.formatted(invalid)))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        }
        mockMvc.perform(post("/api/v1/ingest").contentType(MediaType.APPLICATION_JSON)
                        .content(request.formatted("{\"unknown\":\"" + "a".repeat(98304) + "\"}")))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.code").value("REPORT_TOO_LARGE"));
        org.mockito.Mockito.verifyNoInteractions(bugReportService);
    }
    @Test
    void multipartIngestRequiresOneImageAndKeepsTheReportLimit() throws Exception {
        var json = new MockMultipartFile("report", "report.json", "application/json",
                "{\"title\":\"Checkout\",\"description\":\"Payment failed\"}".getBytes());
        var file = new MockMultipartFile("screenshot", "image.png", "image/png", new byte[]{1});
        var oversized = new MockMultipartFile("report", "report.json", "application/json", new byte[96 * 1024 + 1]);
        when(bugReportService.ingestReport(eq("pk_test"), any(), any(), any(), eq(file)))
                .thenReturn(new IngestReportResponse(UUID.randomUUID(), ReportStatus.OPEN, Instant.now()));

        mockMvc.perform(multipart("/api/v1/ingest").file(json).file(file).header("X-Puruz-Key", "pk_test"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").exists());
        mockMvc.perform(multipart("/api/v1/ingest").file(json).file(file).file(file))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_SCREENSHOT"));
        mockMvc.perform(multipart("/api/v1/ingest").file(json)).andExpect(status().isBadRequest());
        mockMvc.perform(multipart("/api/v1/ingest").file(oversized).file(file))
                .andExpect(status().isPayloadTooLarge());
    }

    @Test
    void recordingUploadsRejectDuplicateAndMixedAttachments() throws Exception {
        var json = new MockMultipartFile("report", "report.json", "application/json",
                "{\"title\":\"Checkout\",\"description\":\"Payment failed\"}".getBytes());
        var video = new MockMultipartFile("recording", "screen.webm", "video/webm", new byte[]{1});
        var image = new MockMultipartFile("screenshot", "image.png", "image/png", new byte[]{1});
        mockMvc.perform(multipart("/api/v1/ingest").file(json).file(video).file(image))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_RECORDING"));
        mockMvc.perform(multipart("/api/v1/ingest").file(json).file(video).file(video))
                .andExpect(status().isBadRequest());
        org.mockito.Mockito.verifyNoInteractions(bugReportService);
    }

    @Test
    void recordingReadRequiresAuthenticationAndDisablesCaching() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        String path = "/api/v1/projects/" + projectId + "/reports/" + reportId + "/recording";
        when(jwtService.parseToken("valid-token"))
                .thenReturn(Optional.of(new AuthenticatedUser(userId, "dev@example.org")));
        byte[] bytes = {1, 2, 3};
        when(bugReportService.getRecording(userId, projectId, reportId)).thenReturn(bytes);
        mockMvc.perform(get(path).header("X-Puruz-Key", "pk_test")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk()).andExpect(content().bytes(bytes))
                .andExpect(content().contentType("video/webm"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void screenshotReadRequiresAnAuthenticatedOwnerAndDisablesCaching() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        String path = "/api/v1/projects/" + projectId + "/reports/" + reportId + "/screenshot";
        when(jwtService.parseToken("valid-token"))
                .thenReturn(Optional.of(new AuthenticatedUser(userId, "dev@example.org")));
        byte[] image = new byte[]{1, 2, 3};
        when(bugReportService.getScreenshot(userId, projectId, reportId))
                .thenReturn(new Screenshot("image/png", image));
        mockMvc.perform(get(path).header("X-Puruz-Key", "pk_test")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(path).header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk()).andExpect(content().bytes(image))
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("Cache-Control", "no-store"));
    }
}
