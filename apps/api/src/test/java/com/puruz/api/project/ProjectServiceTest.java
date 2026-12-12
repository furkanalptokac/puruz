package com.puruz.api.project;

import com.puruz.api.auth.User;
import com.puruz.api.auth.UserRepository;
import com.puruz.api.common.ResourceNotFoundException;
import com.puruz.api.project.ProjectDtos.ProjectResponse;
import com.puruz.api.project.ProjectDtos.UpdateProjectRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private UserRepository userRepository;

    private ProjectService projectService;

    @BeforeEach
    void setUp() {
        projectService = new ProjectService(projectRepository, userRepository);
    }

    @Test
    void updateProject_updatesNameAndOriginsForOwner() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        User owner = new User("dev@puruz.dev", "hash", "Dev");
        Project project = new Project(owner, "Old App", "pk_old123", null);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> inv.getArgument(0));

        ProjectResponse updated = projectService.updateProject(
                ownerId,
                projectId,
                new UpdateProjectRequest("  New App  ", "https://app.example.com", null)
        );

        assertEquals("New App", updated.name());
        assertEquals("https://app.example.com", updated.allowedOrigins());
    }

    @Test
    void ownerCanSetWidgetLanguageAndLegacyUpdatesPreserveIt() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        Project project = new Project(new User("owner@example.com", "hash", "Owner"), "App", "pk_app", null);
        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(projectRepository.findByPublicKey("pk_app")).thenReturn(Optional.of(project));
        when(projectRepository.save(project)).thenReturn(project);

        assertEquals("auto", projectService.getWidgetSettings("pk_app", null).language());
        ProjectResponse updated = projectService.updateProject(
                ownerId, projectId, new UpdateProjectRequest("App", null, "tr"));
        assertEquals("tr", updated.widgetLanguage());

        projectService.updateProject(ownerId, projectId, new UpdateProjectRequest("Renamed", null, null));
        assertEquals("tr", projectService.getWidgetSettings("pk_app", null).language());
    }

    @Test
    void updatesFromOlderClientsPreserveTheIconOnlyPreference() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        Project project = new Project(new User("owner@example.com", "hash", "Owner"), "App", "pk_app", null);
        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(projectRepository.save(project)).thenReturn(project);

        project.updateWidgetSettings("tr", "light", "#17191d", "bottom-left", "", true);
        project.updateDiagnosticSettings(true, true);
        ProjectResponse updated = projectService.updateWidgetSettings(ownerId, projectId,
                new ProjectDtos.WidgetSettings("en", "dark", "#355d9e", "bottom-right", "", null, null, null));

        assertTrue(updated.widgetSettings().iconOnly());
        assertTrue(updated.widgetSettings().captureConsoleErrors());
        assertTrue(updated.widgetSettings().captureNetworkErrors());
        assertEquals("en", updated.widgetLanguage());
    }

    @Test
    void rotatePublicKey_replacesKeyWithFreshSecureRandomKey() {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        User owner = new User("dev@puruz.dev", "hash", "Dev");
        Project project = new Project(owner, "Storefront", "pk_00000000000000000000000000000000", null);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> inv.getArgument(0));

        ProjectResponse rotated = projectService.rotatePublicKey(ownerId, projectId);

        assertTrue(rotated.publicKey().startsWith("pk_"));
        assertEquals(35, rotated.publicKey().length());
        assertNotEquals("pk_00000000000000000000000000000000", rotated.publicKey());
    }

    @Test
    void deleteProject_deletesWhenOwnedAndThrows404Otherwise() {
        UUID ownerId = UUID.randomUUID();
        UUID strangerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        User owner = new User("dev@puruz.dev", "hash", "Dev");
        Project project = new Project(owner, "Storefront", "pk_123", null);

        when(projectRepository.findByIdAndOwnerId(projectId, ownerId)).thenReturn(Optional.of(project));
        when(projectRepository.findByIdAndOwnerId(projectId, strangerId)).thenReturn(Optional.empty());

        projectService.deleteProject(ownerId, projectId);
        verify(projectRepository).delete(project);

        assertThrows(
                ResourceNotFoundException.class,
                () -> projectService.deleteProject(strangerId, projectId)
        );
    }
}
