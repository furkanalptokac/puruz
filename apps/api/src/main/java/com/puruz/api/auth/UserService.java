package com.puruz.api.auth;

import com.puruz.api.auth.AuthDtos.UserResponse;
import com.puruz.api.auth.UserDtos.ChangePasswordRequest;
import com.puruz.api.auth.UserDtos.UpdateProfileRequest;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.ResourceNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND));

        String normalizedAvatar = normalizeAndValidateAvatar(request.avatarUrl(), user.getAvatarUrl());
        user.updateProfile(request.displayName().trim(), normalizedAvatar);
        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new InvalidCredentialsException(ErrorCode.INCORRECT_PASSWORD);
        }

        user.updatePasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    private String normalizeAndValidateAvatar(String rawAvatar, String existingAvatar) {
        if (rawAvatar == null || rawAvatar.isBlank()) {
            return null;
        }
        String trimmed = rawAvatar.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);

        boolean unchangedLegacyUrl = trimmed.equals(existingAvatar)
                && (lower.startsWith("https://") || lower.startsWith("http://"));
        boolean safeRasterDataUrl = lower.startsWith("data:image/png;base64,")
                || lower.startsWith("data:image/jpeg;base64,")
                || lower.startsWith("data:image/webp;base64,");

        if (!unchangedLegacyUrl && !safeRasterDataUrl) {
            throw new BadRequestException(ErrorCode.INVALID_AVATAR);
        }
        return trimmed;
    }
}
