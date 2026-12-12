package com.puruz.api.project;

import com.puruz.api.auth.AuthenticatedUser;
import com.puruz.api.project.ProjectDtos.CreateProjectRequest;
import com.puruz.api.project.ProjectDtos.ProjectResponse;
import com.puruz.api.project.ProjectDtos.UpdateProjectRequest;
import com.puruz.api.project.ProjectDtos.WidgetSettings;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse createProject(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateProjectRequest request
    ) {
        return projectService.createProject(currentUser.id(), request);
    }

    @GetMapping
    public List<ProjectResponse> listProjects(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return projectService.listProjects(currentUser.id());
    }

    @GetMapping("/{projectId}")
    public ProjectResponse getProject(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId
    ) {
        return projectService.getProject(currentUser.id(), projectId);
    }

    @PatchMapping("/{projectId}")
    public ProjectResponse updateProject(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @Valid @RequestBody UpdateProjectRequest request
    ) {
        return projectService.updateProject(currentUser.id(), projectId, request);
    }

    @PutMapping("/{projectId}/widget-settings")
    public ProjectResponse updateWidgetSettings(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId,
            @Valid @RequestBody WidgetSettings settings
    ) {
        return projectService.updateWidgetSettings(currentUser.id(), projectId, settings);
    }

    @PostMapping("/{projectId}/rotate-key")
    public ProjectResponse rotatePublicKey(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId
    ) {
        return projectService.rotatePublicKey(currentUser.id(), projectId);
    }

    @DeleteMapping("/{projectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProject(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID projectId
    ) {
        projectService.deleteProject(currentUser.id(), projectId);
    }
}
