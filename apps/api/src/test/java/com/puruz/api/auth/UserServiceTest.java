package com.puruz.api.auth;

import com.puruz.api.auth.AuthDtos.UserResponse;
import com.puruz.api.auth.UserDtos.ChangePasswordRequest;
import com.puruz.api.auth.UserDtos.UpdateProfileRequest;
import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.InvalidCredentialsException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder);
    }

    @Test
    void updateProfile_keepsExistingLegacyAvatarWhenRenaming() {
        UUID userId = UUID.randomUUID();
        User user = new User("dev@puruz.dev", "hash", "Old Name");
        user.updateProfile("Old Name", "https://example.com/avatar.png");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse result = userService.updateProfile(
                userId,
                new UpdateProfileRequest("  New Name  ", "https://example.com/avatar.png")
        );

        assertEquals("New Name", result.displayName());
        assertEquals("https://example.com/avatar.png", result.avatarUrl());
    }

    @Test
    void updateProfile_clearsAvatarWhenBlank() {
        UUID userId = UUID.randomUUID();
        User user = new User("dev@puruz.dev", "hash", "Dev");
        user.updateProfile("Dev", "https://example.com/old.png");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse result = userService.updateProfile(
                userId,
                new UpdateProfileRequest("Dev", "   ")
        );

        assertNull(result.avatarUrl());
    }

    @Test
    void updateProfile_rejectsUnsafeAvatarSchemes() {
        UUID userId = UUID.randomUUID();
        User user = new User("dev@puruz.dev", "hash", "Dev");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        assertThrows(BadRequestException.class, () -> userService.updateProfile(
                userId, new UpdateProfileRequest("Dev", "https://example.com/new.png")));
        assertThrows(
                BadRequestException.class,
                () -> userService.updateProfile(userId, new UpdateProfileRequest("Dev", "javascript:alert(1)"))
        );
        assertThrows(
                BadRequestException.class,
                () -> userService.updateProfile(
                        userId,
                        new UpdateProfileRequest("Dev", "data:image/svg+xml;base64,PHN2Zz4=")
                )
        );
    }

    @Test
    void changePassword_updatesHashWhenCurrentPasswordMatches() {
        UUID userId = UUID.randomUUID();
        User user = new User("dev@puruz.dev", "old-hash", "Dev");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("oldPass123", "old-hash")).thenReturn(true);
        when(passwordEncoder.encode("newPass456")).thenReturn("new-hash");

        userService.changePassword(userId, new ChangePasswordRequest("oldPass123", "newPass456"));

        assertEquals("new-hash", user.getPasswordHash());
        verify(userRepository).save(user);
    }

    @Test
    void changePassword_throwsUnauthorizedWhenCurrentPasswordIsWrong() {
        UUID userId = UUID.randomUUID();
        User user = new User("dev@puruz.dev", "old-hash", "Dev");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "old-hash")).thenReturn(false);

        assertThrows(
                InvalidCredentialsException.class,
                () -> userService.changePassword(userId, new ChangePasswordRequest("wrong", "newPass456"))
        );
    }
}
