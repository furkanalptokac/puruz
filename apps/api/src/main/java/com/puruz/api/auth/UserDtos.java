package com.puruz.api.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class UserDtos {

    private UserDtos() {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Display name is required")
            @Size(min = 2, max = 120, message = "Display name must be between 2 and 120 characters")
            String displayName,

            @Size(max = 200000, message = "Avatar payload is too large")
            String avatarUrl,

            boolean keepAvatar
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,

            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 100, message = "New password must be between 8 and 100 characters")
            String newPassword
    ) {}
}
