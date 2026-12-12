package com.puruz.api.auth;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.RateLimitExceededException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class EmailChangeServiceTest {
    private final UserRepository users = mock(UserRepository.class);
    private final VerificationMail mail = mock(VerificationMail.class);
    private final PasswordEncoder passwords = mock(PasswordEncoder.class);
    private final EmailChangeService service = new EmailChangeService(users, passwords, mail);
    private final UUID id = UUID.randomUUID();
    private final User user = new User("old@example.org", "hash", "Example");

    @Test
    void onlyChangesAddressAfterProofOfNewMailbox() throws Exception {
        when(users.findLockedById(id)).thenReturn(Optional.of(user));
        when(passwords.matches("password", "hash")).thenReturn(true);
        service.request(id, "New@example.org", "password");
        assertEquals("old@example.org", user.getEmail());
        var token = ArgumentCaptor.forClass(String.class);
        verify(mail).send(eq("new@example.org"), token.capture());
        assertThrows(RateLimitExceededException.class, () -> service.request(id, "other@example.org", "password"));

        var hash = MessageDigest.getInstance("SHA-256").digest(token.getValue().getBytes(StandardCharsets.US_ASCII));
        when(users.findByEmailTokenHash(HexFormat.of().formatHex(hash))).thenReturn(Optional.of(user));
        service.confirm(token.getValue());
        assertEquals("new@example.org", user.getEmail());
        assertNull(user.getPendingEmail());
        assertNull(user.getEmailTokenExpiresAt());
    }

    @Test
    void wrongPasswordCannotStartChange() {
        when(users.findLockedById(id)).thenReturn(Optional.of(user));
        assertThrows(InvalidCredentialsException.class, () -> service.request(id, "new@example.org", "wrong"));
        verifyNoInteractions(mail);
    }

    @Test
    void expiredTokenCannotChangeEmail() {
        user.requestEmailChange("new@example.org", "hash", Instant.now().minusSeconds(1));
        when(users.findByEmailTokenHash(anyString())).thenReturn(Optional.of(user));
        assertThrows(BadRequestException.class, () -> service.confirm("expired"));
        assertEquals("old@example.org", user.getEmail());
    }

    @Test
    void missingSmtpPasswordIsReportedWithoutConnecting() {
        var sender = new VerificationMail("example.org", 465, "mail", "", "mail@example.org", true, "https://example.org");
        var ex = assertThrows(ResponseStatusException.class, () -> sender.send("new@example.org", "example"));
        assertEquals(503, ex.getStatusCode().value());
    }
}
