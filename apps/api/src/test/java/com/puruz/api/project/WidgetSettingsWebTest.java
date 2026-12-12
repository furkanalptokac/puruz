package com.puruz.api.project;

import com.puruz.api.auth.AuthenticatedUser;
import com.puruz.api.auth.JwtAuthenticationFilter;
import com.puruz.api.auth.JwtService;
import com.puruz.api.auth.SecurityConfig;
import com.puruz.api.auth.User;
import com.puruz.api.auth.UserRepository;
import com.puruz.api.common.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({ProjectController.class, WidgetSettingsController.class})
@Import({ProjectService.class, SecurityConfig.class, JwtAuthenticationFilter.class, GlobalExceptionHandler.class})
class WidgetSettingsWebTest {

    private static final String URL = "/api/v1/widget-settings";
    private static final String ORIGIN = "https://app.example.com";
    private static final String KEY = "X-Puruz-Key";

    @Autowired private MockMvc mvc;
    @MockitoBean private ProjectRepository projects;
    @MockitoBean private UserRepository users;
    @MockitoBean private JwtService jwt;

    private Project sampleProject() {
        Project project = new Project(new User("owner@example.com", "hash", "Owner"), "Private", "pk_app", ORIGIN);
        when(projects.findByPublicKey("pk_app")).thenReturn(Optional.of(project));
        return project;
    }

    @Test
    void onlyExposesPresentationSettingsAndDisablesCaching() throws Exception {
        sampleProject().updateDetails("Private", ORIGIN, "tr");
        mvc.perform(get(URL).header(KEY, "pk_app").header(HttpHeaders.ORIGIN, ORIGIN))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(content().json("""
                        {"language":"tr","theme":"light","accentColor":"#17191d",
                         "position":"bottom-right","buttonLabel":"","iconOnly":false,
                         "captureConsoleErrors":false,"captureNetworkErrors":false}
                        """, JsonCompareMode.STRICT));
    }

    private static final String OWNER_URL = "/api/v1/projects/{id}/widget-settings";
    private static final String SETTINGS = """
            {"language":"tr","theme":"dark","accentColor":"#36Ac49",
             "position":"bottom-left","buttonLabel":"  Sorun bildir  ","iconOnly":true,
             "captureConsoleErrors":true,"captureNetworkErrors":false}
            """;

    @Test
    void ownerCanUpdateTheWidgetWithoutChangingProjectDetails() throws Exception {
        Project project = sampleProject();
        UUID owner = UUID.randomUUID();
        UUID id = UUID.randomUUID();
        when(jwt.parseToken("valid")).thenReturn(Optional.of(new AuthenticatedUser(owner, "owner@example.com")));
        when(projects.findByIdAndOwnerId(id, owner)).thenReturn(Optional.of(project));
        when(projects.save(project)).thenReturn(project);
        mvc.perform(put(OWNER_URL, id).header(HttpHeaders.AUTHORIZATION, "Bearer valid")
                        .contentType(MediaType.APPLICATION_JSON).content(SETTINGS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.widgetLanguage").value("tr"))
                .andExpect(jsonPath("$.widgetSettings.iconOnly").value(true))
                .andExpect(jsonPath("$.widgetSettings.captureConsoleErrors").value(true))
                .andExpect(jsonPath("$.widgetSettings.captureNetworkErrors").value(false))
                .andExpect(jsonPath("$.widgetSettings.buttonLabel").value("Sorun bildir"))
                .andExpect(jsonPath("$.name").value("Private"))
                .andExpect(jsonPath("$.allowedOrigins").value(ORIGIN));

        mvc.perform(get(URL).header(KEY, "pk_app").header(HttpHeaders.ORIGIN, ORIGIN))
                .andExpect(status().isOk())
                .andExpect(content().json(SETTINGS.replace("  Sorun bildir  ", "Sorun bildir"), JsonCompareMode.STRICT));
    }

    @Test
    void publicKeyAndUnrelatedAccountsCannotUpdateWidgetSettings() throws Exception {
        UUID id = UUID.randomUUID();
        when(jwt.parseToken("valid")).thenReturn(Optional.of(new AuthenticatedUser(UUID.randomUUID(), "other@example.com")));
        mvc.perform(put(OWNER_URL, id).header(KEY, "pk_app")
                        .contentType(MediaType.APPLICATION_JSON).content(SETTINGS))
                .andExpect(status().isUnauthorized());
        mvc.perform(put(OWNER_URL, id).header(HttpHeaders.AUTHORIZATION, "Bearer valid")
                        .contentType(MediaType.APPLICATION_JSON).content(SETTINGS))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidOrIncompleteSettings() throws Exception {
        when(jwt.parseToken("valid")).thenReturn(Optional.of(new AuthenticatedUser(UUID.randomUUID(), "owner@example.com")));
        for (String body : new String[] {
                "{}", SETTINGS.replace("\"tr\"", "\"fr\""), SETTINGS.replace("dark", "default"),
                SETTINGS.replace("#36Ac49", "red"), SETTINGS.replace("bottom-left", "top"),
                SETTINGS.replace("Sorun bildir", "a".repeat(81)), SETTINGS.replace("Sorun bildir", "a\\nb")
        }) {
            mvc.perform(put(OWNER_URL, UUID.randomUUID()).header(HttpHeaders.AUTHORIZATION, "Bearer valid")
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        }
        verifyNoInteractions(projects);
    }

    @Test
    void allowsCrossOriginKeyHeaderWithoutCredentials() throws Exception {
        mvc.perform(options(URL).header(HttpHeaders.ORIGIN, ORIGIN)
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, KEY))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ORIGIN))
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS));
        verifyNoInteractions(projects);
    }

    @Test
    void rejectsMissingKeyUnknownKeyAndDisallowedOrigin() throws Exception {
        sampleProject();
        mvc.perform(get(URL)).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("MISSING_PROJECT_KEY"));
        mvc.perform(get(URL).header(KEY, "pk_unknown")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_PROJECT_KEY"));
        mvc.perform(get(URL).header(KEY, "pk_app").header(HttpHeaders.ORIGIN, "https://other.example.com"))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ORIGIN_FORBIDDEN"));
    }

    @Test
    void rejectsInvalidLanguageBeforePersistence() throws Exception {
        when(jwt.parseToken("valid")).thenReturn(Optional.of(new AuthenticatedUser(UUID.randomUUID(), "owner@example.com")));
        mvc.perform(patch("/api/v1/projects/{id}", UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"App\",\"widgetLanguage\":\"fr\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldCodes.widgetLanguage").value("Pattern"));
        verifyNoInteractions(projects);
    }

    @Test
    void rejectsAnonymousAndNonOwnerUpdates() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        String body = "{\"name\":\"App\",\"widgetLanguage\":\"en\"}";
        when(jwt.parseToken("valid")).thenReturn(Optional.of(new AuthenticatedUser(userId, "other@example.com")));
        mvc.perform(patch("/api/v1/projects/{id}", projectId).header(KEY, "pk_app")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(patch("/api/v1/projects/{id}", projectId).header(HttpHeaders.AUTHORIZATION, "Bearer valid")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound());
    }
}
