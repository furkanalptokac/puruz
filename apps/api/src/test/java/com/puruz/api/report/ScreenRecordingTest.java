package com.puruz.api.report;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.PayloadTooLargeException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class ScreenRecordingTest {
    // A 16x16 opaque canvas frame encoded by Chrome MediaRecorder with streaming segment sizes.
    private static final String CLIP = "1a45dfa39f4286810142f7810142f2810442f381084282847765626d4287810442858102"
            + "1853806701ffffffffffffff1549a966992ad7b1830f42404d80864368726f6d655741864368726f6d65"
            + "1654ae6bbcaebad7810173c5872cc19715e2d38183810155ee81018685565f565038e09db08110ba811053c08101"
            + "55b09055b1810155b9810155ba810155bb81011f43b67501ffffffffffffffe78100"
            + "a3a3810000801002009d012a1000100000070885858899848801241000606b00feffab5080";

    // A WebM SimpleBlock uses a big-endian timestamp and little-endian VP8 dimensions.
    private String keyFrame(int millis, int width, int height) {
        return "a3a381%04x801002009d012a%04x%04x00070885858899848801241000606b00feffab5080"
                .formatted(millis, Short.reverseBytes((short) width), Short.reverseBytes((short) height));
    }

    private MockMultipartFile clip(String hex) {
        return new MockMultipartFile("recording", "recording.webm", "video/webm", HexFormat.of().parseHex(hex));
    }

    @Test
    void acceptsStreamingVp8WithoutDecodingOrChangingBytes() {
        assertArrayEquals(HexFormat.of().parseHex(CLIP), ScreenRecording.validate(clip(CLIP)));
    }

    @Test
    void acceptsResizedKeyframesWithinTheScreenLimits() {
        String resized = CLIP + keyFrame(53, 16, 12) + keyFrame(203, 14, 10);
        assertArrayEquals(HexFormat.of().parseHex(resized), ScreenRecording.validate(clip(resized)));
    }

    @Test
    void enforcesTheSizeLimitOnEveryKeyframe() {
        for (String frame : new String[]{keyFrame(53, 0, 16), keyFrame(53, 16, 0),
                keyFrame(53, 1921, 16), keyFrame(53, 16, 1081)}) {
            assertThrows(BadRequestException.class, () -> ScreenRecording.validate(clip(CLIP + frame)));
        }
        reject("9d012a10001000", "9d012a10000c00");
    }

    @Test
    void rejectsAudioUnexpectedCodecsOutOfBoundsDimensionsAndLateFrames() {
        reject("838101", "838102");
        reject("565f565038", "415f4f5055");
        reject("b08110", "b082ffff");
        reject("a3a381000080", "a3a381753180");
        reject("e78100", "e7827531");
        reject("9d012a", "000000");
    }

    @Test
    void rejectsTruncationAndUnboundedOrMissingElements() {
        assertThrows(BadRequestException.class, () -> ScreenRecording.validate(clip("1a45dfa300")));
        assertThrows(BadRequestException.class, () -> ScreenRecording.validate(clip(CLIP.substring(0, CLIP.length() - 2))));
        reject("a3a381000080", "a3ff81000080");
        reject("a3a381000080", "eca381000080");
    }

    @Test
    void rejectsWrongTypeAndOversizeBeforeParsing() {
        var disguised = new MockMultipartFile("recording", "screen.webm", "text/plain", HexFormat.of().parseHex(CLIP));
        assertThrows(BadRequestException.class, () -> ScreenRecording.validate(disguised));
        var large = new MockMultipartFile("recording", "screen.webm", "video/webm", new byte[10 * 1024 * 1024 + 1]);
        assertThrows(PayloadTooLargeException.class, () -> ScreenRecording.validate(large));
    }

    private void reject(String from, String to) {
        assertTrue(CLIP.contains(from));
        assertThrows(BadRequestException.class, () -> ScreenRecording.validate(clip(CLIP.replace(from, to))));
    }
}
