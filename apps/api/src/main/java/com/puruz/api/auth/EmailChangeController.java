package com.puruz.api.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class EmailChangeController {
    public record ChangeRequest(@NotBlank @Email @Size(max = 255) String email,
                                @NotBlank @Size(max = 100) String currentPassword) {}
    public record Confirmation(@NotBlank @Pattern(regexp = "[0-9a-f]{64}") String token) {}

    private final EmailChangeService changes;

    public EmailChangeController(EmailChangeService changes) { this.changes = changes; }

    @PostMapping("/users/me/email-changes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void request(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody ChangeRequest body) {
        changes.request(user.id(), body.email(), body.currentPassword());
    }

    @PostMapping("/email-changes/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@Valid @RequestBody Confirmation body) { changes.confirm(body.token()); }
}
