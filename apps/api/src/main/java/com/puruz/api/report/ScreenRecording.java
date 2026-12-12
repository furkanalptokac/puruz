package com.puruz.api.report;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.ErrorCode;
import com.puruz.api.common.PayloadTooLargeException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.BufferUnderflowException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

/** Validate the streaming WebM subset emitted by the widget, without decoding untrusted video. */
final class ScreenRecording {
    private static final int MAX_BYTES = 10 * 1024 * 1024;
    private static final int MAX_MILLIS = 30_000;
    private static final int CLUSTER = 0x1F43B675;
    private static final int SIMPLE_BLOCK = 0xA3;

    private int elementsLeft = 8192;
    private int width;
    private int height;
    private int lastFrame = -1;

    static byte[] validate(MultipartFile file) {
        if (file.getSize() > MAX_BYTES) throw new PayloadTooLargeException(ErrorCode.RECORDING_TOO_LARGE);
        require("video/webm".equals(file.getContentType()));
        try (var stream = file.getInputStream()) {
            byte[] bytes = stream.readNBytes(MAX_BYTES + 1);
            if (bytes.length > MAX_BYTES) throw new PayloadTooLargeException(ErrorCode.RECORDING_TOO_LARGE);
            new ScreenRecording().parse(ByteBuffer.wrap(bytes));
            return bytes;
        } catch (IOException | BufferUnderflowException ex) {
            throw new BadRequestException(ErrorCode.INVALID_RECORDING);
        }
    }

    private void parse(ByteBuffer input) {
        var header = next(input);
        require(header.id == 0x1A45DFA3);
        boolean webm = false;
        while (header.data.hasRemaining()) {
            var field = next(header.data);
            if (field.id == 0x4282) {
                require(!webm && field.matches("webm"));
                webm = true;
            }
        }

        var segment = next(input);
        require(webm && segment.id == 0x18538067 && (segment.open || !input.hasRemaining()));
        boolean info = false;
        boolean tracks = false;
        while (segment.data.hasRemaining()) {
            var field = next(segment.data);
            switch (field.id) {
                case 0x1549A966 -> {
                    require(!info);
                    info = true;
                    checkTiming(field.data);
                }
                case 0x1654AE6B -> {
                    require(!tracks);
                    tracks = true;
                    checkTrack(field.data);
                }
                case CLUSTER -> {
                    require(info && tracks);
                    checkCluster(field);
                }
                case 0xEC, 0x114D9B74, 0x1C53BB6B -> { /* Padding, seek index or cues. */ }
                default -> throw new BadRequestException(ErrorCode.INVALID_RECORDING);
            }
        }
        require(lastFrame >= 0);
    }

    private void checkTiming(ByteBuffer info) {
        while (info.hasRemaining()) {
            var field = next(info);
            if (field.id == 0x2AD7B1) require(field.number() == 1_000_000); // One millisecond per tick.
            if (field.id == 0x4489) {
                require(field.data.remaining() == 4 || field.data.remaining() == 8);
                double duration = field.data.remaining() == 4 ? field.data.getFloat() : field.data.getDouble();
                require(duration >= 0 && duration <= MAX_MILLIS);
            }
        }
    }

    private void checkTrack(ByteBuffer tracks) {
        var entry = next(tracks);
        require(entry.id == 0xAE && !tracks.hasRemaining());
        boolean video = false;
        boolean vp8 = false;
        boolean firstTrack = false;
        while (entry.data.hasRemaining()) {
            var field = next(entry.data);
            switch (field.id) {
                case 0xD7 -> { require(field.number() == 1); firstTrack = true; }
                case 0x83 -> { require(field.number() == 1); video = true; }
                case 0x86 -> { require(field.matches("V_VP8")); vp8 = true; }
                case 0xE0 -> {
                    while (field.data.hasRemaining()) {
                        var prop = next(field.data);
                        if (prop.id == 0xB0) width = prop.number();
                        if (prop.id == 0xBA) height = prop.number();
                    }
                }
                // Reject audio, content encodings, custom time scales and codec initialization data.
                case 0xE1, 0x6D80, 0x23314F, 0x63A2 -> throw new BadRequestException(ErrorCode.INVALID_RECORDING);
                case 0x23E383 -> require(field.number() <= 1_000_000_000);
            }
        }
        require(firstTrack && video && vp8);
        checkDimensions(width, height);
    }

    private static void checkDimensions(int width, int height) {
        require(width > 0 && width <= 1920 && height > 0 && height <= 1080);
    }

    private void checkKeyFrame(ByteBuffer frame) {
        frame.getShort();
        require(frame.getShort() == (short) 0x9d01 && frame.get() == 0x2a);
        int frameWidth = Short.reverseBytes(frame.getShort()) & 0x3fff;
        int frameHeight = Short.reverseBytes(frame.getShort()) & 0x3fff;
        checkDimensions(frameWidth, frameHeight);
        // Chrome can resize a captured tab after writing the initial WebM track header.
        if (lastFrame < 0) require(frameWidth == width && frameHeight == height);
        require(frame.hasRemaining());
    }

    private void checkCluster(Element cluster) {
        int base = -1;
        while (cluster.data.hasRemaining()) {
            // Streaming recorders often omit cluster sizes. A sibling starts the next cluster.
            if (cluster.open && cluster.data.remaining() >= 4
                    && cluster.data.getInt(cluster.data.position()) == CLUSTER) return;
            var field = next(cluster.data);
            switch (field.id) {
                case 0xE7 -> {
                    require(base == -1);
                    base = field.number();
                    require(base >= 0 && base <= MAX_MILLIS);
                }
                case SIMPLE_BLOCK -> {
                    require(base >= 0 && field.data.get() == (byte) 0x81);
                    int time = base + field.data.getShort();
                    require(time >= 0 && time >= lastFrame && time <= MAX_MILLIS);
                    require((field.data.get() & 6) == 0); // No lacing (multiple frames in one block).
                    require(field.data.remaining() >= 3);
                    boolean keyFrame = (field.data.get() & 1) == 0;
                    require(lastFrame >= 0 || keyFrame);
                    if (keyFrame) checkKeyFrame(field.data);
                    lastFrame = time;
                }
                case 0xEC, 0xA7, 0xAB -> { /* Padding or cluster offsets. */ }
                default -> throw new BadRequestException(ErrorCode.INVALID_RECORDING);
            }
        }
    }

    // EBML encodes IDs and sizes with a leading bit identifying the number of bytes.
    // Children can only consume bytes inside their parent's slice.
    private Element next(ByteBuffer input) {
        require(--elementsLeft >= 0);
        int id = (int) variable(input, true);
        long size = variable(input, false);
        if (size == -1) {
            require(id == 0x18538067 || id == CLUSTER);
            return new Element(id, input, true);
        }
        require(size <= input.remaining());
        var data = input.slice(input.position(), (int) size);
        input.position(input.position() + (int) size);
        return new Element(id, data, false);
    }

    private long variable(ByteBuffer input, boolean id) {
        int first = Byte.toUnsignedInt(input.get());
        int length = Integer.numberOfLeadingZeros(first) - 23;
        require(length <= (id ? 4 : 8));
        long value = id ? first : first & (0xff >> length);
        for (int i = 1; i < length; i++) value = (value << 8) | Byte.toUnsignedInt(input.get());
        return !id && value == (1L << (7 * length)) - 1 ? -1 : value;
    }

    private record Element(int id, ByteBuffer data, boolean open) {
        int number() {
            require(data.hasRemaining() && data.remaining() <= 8);
            long value = 0;
            while (data.hasRemaining()) value = (value << 8) | Byte.toUnsignedInt(data.get());
            require(value >= 0 && value <= Integer.MAX_VALUE);
            return (int) value;
        }

        boolean matches(String text) {
            return data.equals(ByteBuffer.wrap(text.getBytes(StandardCharsets.US_ASCII)));
        }
    }

    private static void require(boolean valid) {
        if (!valid) throw new BadRequestException(ErrorCode.INVALID_RECORDING);
    }
}
