package com.puruz.api.auth;

import com.puruz.api.auth.AuthDtos.UserResponse;
import com.puruz.api.auth.UserDtos.ChangePasswordRequest;
import com.puruz.api.auth.UserDtos.UpdateProfileRequest;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.ResourceNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AvatarService avatars;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, AvatarService avatars) {
        this.avatars = avatars;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND));

        String legacyAvatar = request.keepAvatar() ? user.getAvatarUrl() : avatars.update(user, request.avatarUrl());
        user.updateProfile(request.displayName().trim(), legacyAvatar);
        User saved = userRepository.save(user);
        return UserResponse.from(saved, request.keepAvatar() ? avatars.readForSession(saved) : avatars.read(saved));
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
}
