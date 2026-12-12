package com.puruz.api.auth;

import com.puruz.api.auth.AuthDtos.AuthResponse;
import com.puruz.api.auth.AuthDtos.LoginRequest;
import com.puruz.api.auth.AuthDtos.RegisterRequest;
import com.puruz.api.common.ConflictException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.image.ImageStorage;
import com.puruz.api.image.StoredImageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private ImageStorage storage;

    @Mock
    private StoredImageRepository images;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, passwordEncoder, jwtService, new AvatarService(images, storage));
    }

    @Test
    void register_normalizesEmailHashesPasswordAndReturnsToken() {
        RegisterRequest request = new RegisterRequest("  Furkan@Example.COM  ", "StrongPass123!", "  Furkan  ");

        when(userRepository.existsByEmailIgnoreCase("furkan@example.com")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass123!")).thenReturn("$2a$10$hashed");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            ReflectionTestUtils.setField(u, "id", UUID.randomUUID());
            return u;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("signed-jwt");
        when(jwtService.getExpirationSeconds()).thenReturn(86400L);

        AuthResponse response = authService.register(request);

        ArgumentCaptor<User> savedUserCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(savedUserCaptor.capture());

        assertThat(savedUserCaptor.getValue().getEmail()).isEqualTo("furkan@example.com");
        assertThat(savedUserCaptor.getValue().getPasswordHash()).isEqualTo("$2a$10$hashed");
        assertThat(savedUserCaptor.getValue().getDisplayName()).isEqualTo("Furkan");
        assertThat(response.accessToken()).isEqualTo("signed-jwt");
        assertThat(response.tokenType()).isEqualTo("Bearer");
    }

    @Test
    void register_throwsConflictWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest("taken@example.com", "StrongPass123!", "Furkan");
        when(userRepository.existsByEmailIgnoreCase("taken@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ConflictException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void login_throwsInvalidCredentialsWhenPasswordDoesNotMatch() {
        User existing = new User("dev@example.com", "$2a$10$hashed", "Furkan");
        when(userRepository.findByEmailIgnoreCase("dev@example.com")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("WrongPass!", "$2a$10$hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(new LoginRequest("dev@example.com", "WrongPass!")))
                .isInstanceOf(InvalidCredentialsException.class);
    }
}
