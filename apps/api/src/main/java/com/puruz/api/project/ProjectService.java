package com.puruz.api.project;

import com.puruz.api.auth.User;
import com.puruz.api.auth.UserRepository;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.ForbiddenException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.project.ProjectDtos.CreateProjectRequest;
import com.puruz.api.project.ProjectDtos.ProjectResponse;
import com.puruz.api.project.ProjectDtos.UpdateProjectRequest;
import com.puruz.api.project.ProjectDtos.WidgetSettings;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class ProjectService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final HexFormat HEX_FORMAT = HexFormat.of();

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    public ProjectService(ProjectRepository projectRepository, UserRepository userRepository) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ProjectResponse createProject(UUID ownerId, CreateProjectRequest request) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND));

        String publicKey = generatePublicKey();
        String origins = request.allowedOrigins() != null ? request.allowedOrigins().trim() : null;
        if (origins != null && origins.isEmpty()) {
            origins = null;
        }

        Project saved = projectRepository.save(
                new Project(owner, request.name().trim(), publicKey, origins)
        );
        return ProjectResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> listProjects(UUID ownerId) {
        return projectRepository.findAllByOwnerIdOrderByCreatedAtDesc(ownerId)
                .stream()
                .map(ProjectResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProject(UUID ownerId, UUID projectId) {
        Project project = getOwnedProjectOrThrow(ownerId, projectId);
        return ProjectResponse.from(project);
    }

    @Transactional
    public ProjectResponse updateProject(UUID ownerId, UUID projectId, UpdateProjectRequest request) {
        Project project = getOwnedProjectOrThrow(ownerId, projectId);
        String origins = normalizeOrigins(request.allowedOrigins());
        project.updateDetails(request.name().trim(), origins, request.widgetLanguage());
        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional
    public ProjectResponse updateWidgetSettings(UUID ownerId, UUID projectId, WidgetSettings settings) {
        Project project = getOwnedProjectOrThrow(ownerId, projectId);
        project.updateWidgetSettings(settings.language(), settings.theme(), settings.accentColor(),
                settings.position(), settings.buttonLabel(), settings.iconOnly());
        project.updateDiagnosticSettings(settings.captureConsoleErrors(), settings.captureNetworkErrors());
        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional
    public ProjectResponse rotatePublicKey(UUID ownerId, UUID projectId) {
        Project project = getOwnedProjectOrThrow(ownerId, projectId);
        project.rotatePublicKey(generatePublicKey());
        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional
    public void deleteProject(UUID ownerId, UUID projectId) {
        Project project = getOwnedProjectOrThrow(ownerId, projectId);
        projectRepository.delete(project);
    }

    @Transactional(readOnly = true)
    public Project getOwnedProjectOrThrow(UUID ownerId, UUID projectId) {
        return projectRepository.findByIdAndOwnerId(projectId, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.PROJECT_NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public WidgetSettings getWidgetSettings(String publicKey, String requestOrigin) {
        Project project = getWidgetProjectOrThrow(publicKey, requestOrigin);
        return WidgetSettings.from(project);
    }

    @Transactional(readOnly = true)
    public Project getWidgetProjectOrThrow(String publicKey, String requestOrigin) {
        if (publicKey == null || publicKey.isBlank()) {
            throw new InvalidCredentialsException(ErrorCode.MISSING_PROJECT_KEY);
        }

        Project project = projectRepository.findByPublicKey(publicKey.trim())
                .orElseThrow(() -> new InvalidCredentialsException(ErrorCode.INVALID_PROJECT_KEY));

        verifyOriginIfConfigured(project, requestOrigin);
        return project;
    }

    private void verifyOriginIfConfigured(Project project, String requestOrigin) {
        String configured = project.getAllowedOrigins();
        if (configured == null || configured.isBlank() || requestOrigin == null || requestOrigin.isBlank()) {
            return;
        }
        boolean allowed = Arrays.stream(configured.split(","))
                .map(String::trim)
                .anyMatch(origin -> origin.equalsIgnoreCase(requestOrigin.trim()));
        if (!allowed) {
            throw new ForbiddenException(ErrorCode.ORIGIN_FORBIDDEN);
        }
    }

    private String normalizeOrigins(String rawOrigins) {
        if (rawOrigins == null) return null;
        String trimmed = rawOrigins.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String generatePublicKey() {
        byte[] bytes = new byte[16];
        SECURE_RANDOM.nextBytes(bytes);
        return "pk_" + HEX_FORMAT.formatHex(bytes);
    }
}
