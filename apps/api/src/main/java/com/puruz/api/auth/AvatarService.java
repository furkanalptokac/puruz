package com.puruz.api.auth;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.image.StoredImage;
import com.puruz.api.image.StoredImageRepository;
import org.springframework.stereotype.Service;

import java.nio.ByteBuffer;
import java.util.Base64;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class AvatarService {
    private static final Pattern INLINE = Pattern.compile(
            "data:(image/(?:png|jpeg|webp));base64,([a-zA-Z0-9+/]+={0,2})", Pattern.CASE_INSENSITIVE);
    private final StoredImageRepository images;

    public AvatarService(StoredImageRepository images) {
        this.images = images;
    }

    public String read(User user) {
        if (user.getAvatarUrl() != null) return user.getAvatarUrl();
        return images.findByUserId(user.getId()).map(image -> "data:" + image.getMediaType()
                + ";base64," + Base64.getEncoder().encodeToString(image.getContent())).orElse(null);
    }

    // Return only the legacy value that should remain in users.avatar_url.
    public String update(User user, String value) {
        String input = value == null || value.isBlank() ? null : value.trim();
        if (input != null && input.equals(user.getAvatarUrl())) return input;

        var existing = images.findByUserId(user.getId());
        if (input == null) {
            existing.ifPresent(images::delete);
            return null;
        }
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
        StoredImage avatar = existing.orElseGet(() -> StoredImage.avatar(user.getId()));
        avatar.replace(type, content);
        images.save(avatar);
        return null;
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
