package com.puruz.api.project;

import jakarta.validation.constraints.NotBlank;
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
            String allowedOrigins
    ) {}

    public record ProjectResponse(
            UUID id,
            String name,
            String publicKey,
            String allowedOrigins,
            Instant createdAt
    ) {
        public static ProjectResponse from(Project project) {
            return new ProjectResponse(
                    project.getId(),
                    project.getName(),
                    project.getPublicKey(),
                    project.getAllowedOrigins(),
                    project.getCreatedAt()
            );
        }
    }
}
