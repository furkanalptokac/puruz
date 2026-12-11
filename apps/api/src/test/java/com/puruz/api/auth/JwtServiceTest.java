package com.puruz.api.auth;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final String VALID_SECRET = "test-secret-key-that-is-at-least-32-bytes-long";

    @Test
    void generateAndParseToken_returnsAuthenticatedUser() {
        JwtService jwtService = new JwtService(new JwtProperties(VALID_SECRET, 3600));
        User user = new User("dev@puruz.dev", "hashed-password", "Furkan");
        UUID userId = UUID.randomUUID();
        ReflectionTestUtils.setField(user, "id", userId);

        String token = jwtService.generateToken(user);
        Optional<AuthenticatedUser> parsed = jwtService.parseToken(token);

        assertThat(parsed).isPresent();
        assertThat(parsed.get().id()).isEqualTo(userId);
        assertThat(parsed.get().email()).isEqualTo("dev@puruz.dev");
    }

    @Test
    void parseToken_returnsEmptyForTamperedToken() {
        JwtService jwtService = new JwtService(new JwtProperties(VALID_SECRET, 3600));

        assertThat(jwtService.parseToken("not.a.valid.jwt")).isEmpty();
    }

    @Test
    void constructor_rejectsShortSecret() {
        assertThatThrownBy(() -> new JwtService(new JwtProperties("too-short", 3600)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("at least 32 bytes");
    }
}
