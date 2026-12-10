package com.puruz.api.common;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1")
public class HealthController {

    public record HealthResponse(String service, String status, Instant timestamp) {}

    @GetMapping("/health")
    public HealthResponse health() {
        return new HealthResponse("puruz-api", "UP", Instant.now());
    }
}
