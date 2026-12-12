package com.puruz.api.auth;

import com.puruz.api.auth.AuthDtos.AuthResponse;
import com.puruz.api.auth.AuthDtos.LoginRequest;
import com.puruz.api.auth.AuthDtos.RegisterRequest;
import com.puruz.api.auth.AuthDtos.UserResponse;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.ConflictException;
import com.puruz.api.common.InvalidCredentialsException;
import com.puruz.api.common.ResourceNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AvatarService avatars;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AvatarService avatars
    ) {
        this.avatars = avatars;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException(ErrorCode.EMAIL_IN_USE);
        }

        String hashedPassword = passwordEncoder.encode(request.password());
        User savedUser = userRepository.save(
                new User(normalizedEmail, hashedPassword, request.displayName().trim())
        );

        String token = jwtService.generateToken(savedUser);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), UserResponse.from(savedUser, null));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new InvalidCredentialsException(ErrorCode.INVALID_CREDENTIALS));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException(ErrorCode.INVALID_CREDENTIALS);
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), UserResponse.from(user, avatars.readForSession(user)));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND));
        return UserResponse.from(user, avatars.readForSession(user));
    }
}
