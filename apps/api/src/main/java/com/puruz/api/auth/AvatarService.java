package com.puruz.api.auth;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.StorageUnavailableException;
import com.puruz.api.image.ImageStorage;
import com.puruz.api.image.StoredImage;
import com.puruz.api.image.StoredImageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.nio.ByteBuffer;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class AvatarService {
    private static final Logger log = LoggerFactory.getLogger(AvatarService.class);
    private static final Pattern INLINE = Pattern.compile(
            "data:(image/(?:png|jpeg|webp));base64,([a-zA-Z0-9+/]+={0,2})", Pattern.CASE_INSENSITIVE);
    private final StoredImageRepository images;
    private final ImageStorage storage;

    public AvatarService(StoredImageRepository images, ImageStorage storage) {
        this.storage = storage;
        this.images = images;
    }

    // A missing photo must not prevent sign-in or invalidate a session.
    public String readForSession(User user) {
        try {
            return read(user);
        } catch (StorageUnavailableException ex) {
            log.warn("Could not load the profile photo for user {}", user.getId());
            return null;
        }
    }

    public String read(User user) {
        if (user.getAvatarUrl() != null) return user.getAvatarUrl();
        return images.findByUserId(user.getId()).map(image -> "data:" + image.getMediaType()
                + ";base64," + Base64.getEncoder().encodeToString(storage.read(image))).orElse(null);
    }

    // Return only the legacy value that should remain in users.avatar_url.
    public String update(User user, String value) {
        String input = value == null || value.isBlank() ? null : value.trim();
        if (input != null && input.equals(user.getAvatarUrl())) return input;

        if (input == null) {
            images.findByUserId(user.getId()).ifPresent(images::delete);
            return null;
        }
        storeInline(user.getId(), input);
        return null;
    }

    public void storeInline(UUID userId, String input) {
        var match = INLINE.matcher(input);
        if (!match.matches()) throw new BadRequestException(ErrorCode.INVALID_AVATAR);
        byte[] content;
        try {
            content = Base64.getDecoder().decode(match.group(2));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(ErrorCode.INVALID_AVATAR);
        }
        String type = match.group(1).toLowerCase(Locale.ROOT);
        if (content.length > 150000 || !matchesFormat(type, content)) {
            throw new BadRequestException(ErrorCode.INVALID_AVATAR);
        }
        StoredImage avatar = images.findByUserId(userId).orElseGet(() -> StoredImage.avatar(userId));
        storage.write(avatar, type, content);
        images.save(avatar);
    }

    private boolean matchesFormat(String type, byte[] data) {
        if (data.length < 12) return false;
        var header = ByteBuffer.wrap(data);
        return switch (type) {
            case "image/png" -> header.getLong() == 0x89504e470d0a1a0aL;
            case "image/jpeg" -> header.getShort() == (short) 0xffd8 && data[2] == (byte) 0xff;
            case "image/webp" -> header.getInt() == 0x52494646 && header.getInt(8) == 0x57454250;
            default -> false;
        };
    }
}
