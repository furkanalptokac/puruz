package com.puruz.api.report;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.PayloadTooLargeException;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Locale;

public record Screenshot(String mediaType, byte[] content) {
    private static final int MAX_BYTES = 3 * 1024 * 1024;
    private static final int MAX_SIDE = 2560;

    static Screenshot validate(MultipartFile file) {
        if (file.getSize() > MAX_BYTES) throw new PayloadTooLargeException(ErrorCode.SCREENSHOT_TOO_LARGE);
        String type = file.getContentType();
        if (file.isEmpty() || !("image/png".equals(type) || "image/jpeg".equals(type))) {
            throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
        }

        try (var stream = file.getInputStream(); var input = new MemoryCacheImageInputStream(stream)) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
            var reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!type.equals("image/" + format)) throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
                reader.setInput(input, true, true);
                // Reject oversized dimensions before allocating the decoded image.
                if (reader.getWidth(0) > MAX_SIDE || reader.getHeight(0) > MAX_SIDE) {
                    throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
                }
                reader.addIIOReadWarningListener((source, warning) -> {
                    throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
                });
                var pixels = reader.read(0);
                // Encode only decoded pixels. Discard filenames, EXIF and trailing input.
                var bytes = new ByteArrayOutputStream();
                try (var output = new MemoryCacheImageOutputStream(bytes)) {
                    if (!ImageIO.write(pixels, format, output)) {
                        throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
                    }
                }
                if (bytes.size() > MAX_BYTES) throw new PayloadTooLargeException(ErrorCode.SCREENSHOT_TOO_LARGE);
                return new Screenshot(type, bytes.toByteArray());
            } finally {
                reader.dispose();
            }
        } catch (IOException | UncheckedIOException | IllegalArgumentException | IndexOutOfBoundsException ex) {
            throw new BadRequestException(ErrorCode.INVALID_SCREENSHOT);
        }
    }
}
