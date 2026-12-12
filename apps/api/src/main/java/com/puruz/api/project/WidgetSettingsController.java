package com.puruz.api.project;

import com.puruz.api.project.ProjectDtos.WidgetSettingsResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WidgetSettingsController {

    private final ProjectService projectService;

    public WidgetSettingsController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping("/api/v1/widget-settings")
    public ResponseEntity<WidgetSettingsResponse> getSettings(
            @RequestHeader(name = "X-Puruz-Key", required = false) String publicKey,
            @RequestHeader(name = HttpHeaders.ORIGIN, required = false) String origin
    ) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(projectService.getWidgetSettings(publicKey, origin));
    }
}
