package com.puruz.api.project;

import com.puruz.api.auth.User;
import com.puruz.api.auth.UserRepository;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.project.ProjectDtos.CreateProjectRequest;
import com.puruz.api.project.ProjectDtos.ProjectResponse;
import com.puruz.api.project.ProjectDtos.UpdateProjectRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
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
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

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
        project.updateDetails(request.name().trim(), origins);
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
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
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
