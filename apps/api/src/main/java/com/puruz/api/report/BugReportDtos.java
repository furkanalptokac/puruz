package com.puruz.api.report;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class BugReportDtos {

    private BugReportDtos() {}

    public record IngestReportRequest(
            @NotBlank(message = "Title is required")
            @Size(min = 3, max = 200, message = "Title must be between 3 and 200 characters")
            String title,

            @NotBlank(message = "Description is required")
            @Size(min = 5, max = 5000, message = "Description must be between 5 and 5000 characters")
            String description,

            ReportSeverity severity,

            @Size(max = 2048, message = "Page URL must be at most 2048 characters")
            String pageUrl,

            @Size(max = 512, message = "User agent must be at most 512 characters")
            String userAgent,

            @Email(message = "Reporter email must be valid")
            @Size(max = 255)
            String reporterEmail
    ) {}

    public record IngestReportResponse(
            UUID id,
            ReportStatus status,
            Instant createdAt
    ) {
        public static IngestReportResponse from(BugReport report) {
            return new IngestReportResponse(
                    report.getId(),
                    report.getStatus(),
                    report.getCreatedAt()
            );
        }
    }

    public record UpdateReportStatusRequest(
            @NotNull(message = "Status is required")
            ReportStatus status
    ) {}

    public record BugReportResponse(
            UUID id,
            UUID projectId,
            String title,
            String description,
            ReportStatus status,
            ReportSeverity severity,
            String pageUrl,
            String userAgent,
            String reporterEmail,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static BugReportResponse from(BugReport report) {
            return new BugReportResponse(
                    report.getId(),
                    report.getProject().getId(),
                    report.getTitle(),
                    report.getDescription(),
                    report.getStatus(),
                    report.getSeverity(),
                    report.getPageUrl(),
                    report.getUserAgent(),
                    report.getReporterEmail(),
                    report.getCreatedAt(),
                    report.getUpdatedAt()
            );
        }
    }
}
