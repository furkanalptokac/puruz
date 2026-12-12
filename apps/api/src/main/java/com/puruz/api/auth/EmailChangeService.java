package com.puruz.api.auth;

import com.puruz.api.common.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

@Service
public class EmailChangeService {
    private static final Duration LIFETIME = Duration.ofMinutes(30);
    private final SecureRandom random = new SecureRandom();
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final VerificationMail mail;

    public EmailChangeService(UserRepository users, PasswordEncoder passwords, VerificationMail mail) {
        this.users = users;
        this.passwords = passwords;
        this.mail = mail;
    }

    @Transactional
    public void request(UUID userId, String address, String password) {
        User user = users.findLockedById(userId).orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        if (!passwords.matches(password, user.getPasswordHash())) {
            throw new InvalidCredentialsException("Current password is incorrect");
        }
        String email = address.trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) throw unavailable();
        Instant now = Instant.now();
        if (user.getEmailTokenExpiresAt() != null &&
                user.getEmailTokenExpiresAt().minus(LIFETIME).plusSeconds(60).isAfter(now)) {
            throw new RateLimitExceededException("Please wait a minute before requesting another email", 60);
        }
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        user.requestEmailChange(email, hash(token), now.plus(LIFETIME));
        mail.send(email, token);
    }

    @Transactional
    public void confirm(String token) {
        User user = users.findByEmailTokenHash(hash(token))
                .orElseThrow(EmailChangeService::invalidLink);
        if (!user.getEmailTokenExpiresAt().isAfter(Instant.now())) throw invalidLink();
        if (users.existsByEmailIgnoreCase(user.getPendingEmail())) throw unavailable();
        user.confirmEmailChange();
        try {
            users.flush();
        } catch (DataIntegrityViolationException ex) {
            throw unavailable();
        }
    }

    private static BadRequestException invalidLink() {
        return new BadRequestException("This verification link has expired or was already used");
    }

    private static ConflictException unavailable() {
        return new ConflictException("This address cannot be used for this change");
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
