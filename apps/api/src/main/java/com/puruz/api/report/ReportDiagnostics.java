package com.puruz.api.report;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.puruz.api.project.Project;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

/** A snapshot of explicitly selected metadata. No arbitrary maps, headers, bodies or stack traces. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ReportDiagnostics(
        @Valid Device device,
        @Size(max = 10) List<@NotNull @Valid ConsoleError> consoleErrors,
        @Size(max = 10) List<@NotNull @Valid NetworkError> networkErrors
) {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Device(
            @Pattern(regexp = "Chrome|Firefox|Safari|Edge|Opera|Samsung Internet") String browser,
            @Pattern(regexp = "[0-9]{1,6}(\\.[0-9]{1,8}){0,4}") String browserVersion,
            @Pattern(regexp = "Windows|macOS|Linux|Android|iOS|ChromeOS") String os,
            @Min(1) @Max(100000) Integer screenWidth,
            @Min(1) @Max(100000) Integer screenHeight,
            @Min(1) @Max(100000) Integer viewportWidth,
            @Min(1) @Max(100000) Integer viewportHeight,
            @Size(max = 35) @Pattern(regexp = "[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8}){0,16}") String language
    ) {}

    public enum ErrorKind { CONSOLE, EXCEPTION, REJECTION }
    public enum Failure { NETWORK, TIMEOUT, ABORT }

    public record ConsoleError(
            @NotNull ErrorKind kind,
            @NotBlank @Size(max = 240) String message,
            @Positive @Max(253402300799999L) long timestamp
    ) {
        ConsoleError sanitized() {
            return new ConsoleError(kind, DiagnosticPrivacy.message(message), timestamp);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record NetworkError(
            @NotNull @Pattern(regexp = "GET|HEAD|POST|PUT|DELETE|PATCH|OPTIONS|OTHER") String method,
            @NotBlank @Size(max = 256) @Pattern(regexp = "/.*") String path,
            @Min(400) @Max(599) Integer status,
            Failure failure,
            @NotNull @Min(0) @Max(86400000) Integer durationMs,
            @Positive @Max(253402300799999L) long timestamp
    ) {
        @JsonIgnore
        @AssertTrue(message = "Provide either an HTTP error status or a failure type")
        public boolean isOutcomeValid() {
            return (status == null) != (failure == null);
        }

        NetworkError sanitized() {
            return new NetworkError(method, DiagnosticPrivacy.path(path, 256), status, failure, durationMs, timestamp);
        }
    }

    ReportDiagnostics forProject(Project project) {
        // A page may have loaded its settings before the owner disabled collection.
        List<ConsoleError> console = project.isCaptureConsoleErrors() && consoleErrors != null
                ? consoleErrors.stream().map(ConsoleError::sanitized).toList() : List.of();
        List<NetworkError> network = project.isCaptureNetworkErrors() && networkErrors != null
                ? networkErrors.stream().map(NetworkError::sanitized).toList() : List.of();
        return device == null && console.isEmpty() && network.isEmpty()
                ? null : new ReportDiagnostics(device, console, network);
    }
}
