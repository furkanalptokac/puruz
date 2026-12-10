package com.puruz.api.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "puruz.jwt")
public record JwtProperties(
        String secret,
        long expirationSeconds
) {}
