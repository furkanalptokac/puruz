package com.puruz.api.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ProjectDtos {

    private ProjectDtos() {}

    public record CreateProjectRequest(
            @NotBlank(message = "Project name is required")
            @Size(min = 2, max = 120, message = "Project name must be between 2 and 120 characters")
            String name,

            @Size(max = 1000, message = "Allowed origins must be at most 1000 characters")
            String allowedOrigins
    ) {}

    public record UpdateProjectRequest(
            @NotBlank(message = "Project name is required")
            @Size(min = 2, max = 120, message = "Project name must be between 2 and 120 characters")
            String name,

            @Size(max = 1000, message = "Allowed origins must be at most 1000 characters")
            String allowedOrigins,

            @Pattern(regexp = "auto|en|tr", message = "Widget language must be auto, en or tr")
            String widgetLanguage
    ) {}

    // Only include values that can be shared with anonymous website visitors.
    public record WidgetSettings(
            @NotNull @Pattern(regexp = "auto|en|tr") String language,
            @NotNull @Pattern(regexp = "light|dark") String theme,
            @NotNull @Pattern(regexp = "#[0-9a-fA-F]{6}") String accentColor,
            @NotNull @Pattern(regexp = "bottom-left|bottom-right") String position,
            @NotNull @Size(max = 80) @Pattern(regexp = "[^\\p{Cc}]*") String buttonLabel,
            Boolean iconOnly,
            Boolean captureConsoleErrors,
            Boolean captureNetworkErrors
    ) {
        public static WidgetSettings from(Project project) {
            return new WidgetSettings(
                    project.getWidgetLanguage(),
                    project.getWidgetTheme(),
                    project.getWidgetAccentColor(),
                    project.getWidgetPosition(),
                    project.getWidgetButtonLabel(),
                    project.isWidgetIconOnly(),
                    project.isCaptureConsoleErrors(),
                    project.isCaptureNetworkErrors()
            );
        }
    }

    public record ProjectResponse(
            UUID id,
            String name,
            String publicKey,
            String allowedOrigins,
            String widgetLanguage,
            WidgetSettings widgetSettings,
            Instant createdAt
    ) {
        public static ProjectResponse from(Project project) {
            return new ProjectResponse(
                    project.getId(),
                    project.getName(),
                    project.getPublicKey(),
                    project.getAllowedOrigins(),
                    project.getWidgetLanguage(),
                    WidgetSettings.from(project),
                    project.getCreatedAt()
            );
        }
    }
}
