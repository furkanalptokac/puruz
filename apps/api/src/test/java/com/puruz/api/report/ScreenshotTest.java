package com.puruz.api.report;

import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.PayloadTooLargeException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ScreenshotTest {

    private MockMultipartFile image(String format, int width) throws IOException {
        var data = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, 15, BufferedImage.TYPE_INT_RGB), format, data);
        data.write("trailing metadata".getBytes());
        return new MockMultipartFile("screenshot", "name", "image/" + format, data.toByteArray());
    }

    @Test
    void rewritesOnlyPixelsForSupportedImages() throws IOException {
        for (String format : new String[]{"png", "jpeg"}) {
            var screenshot = Screenshot.validate(image(format, 160));
            var pixels = ImageIO.read(new ByteArrayInputStream(screenshot.content()));
            assertThat(pixels.getWidth()).isEqualTo(160);
            assertThat(pixels.getHeight()).isEqualTo(15);
            assertThat(screenshot.mediaType()).isEqualTo("image/" + format);
            assertThat(new String(screenshot.content(), java.nio.charset.StandardCharsets.ISO_8859_1))
                    .doesNotContain("trailing metadata");
        }
    }

    @Test
    void rejectsEmptySpoofedAndMismatchedImages() throws IOException {
        for (byte[] data : new byte[][]{new byte[0], "<svg/>".getBytes(), image("jpeg", 20).getBytes()}) {
            var file = new MockMultipartFile("screenshot", "screen.png", "image/png", data);
            assertThatThrownBy(() -> Screenshot.validate(file)).isInstanceOf(BadRequestException.class);
        }
    }

    @Test
    void boundsBothEncodedAndDecodedSize() {
        assertThatThrownBy(() -> Screenshot.validate(image("png", 2561))).isInstanceOf(BadRequestException.class);
        var huge = new MockMultipartFile("screenshot", "img.png", "image/png", new byte[3 * 1024 * 1024 + 1]);
        assertThatThrownBy(() -> Screenshot.validate(huge)).isInstanceOf(PayloadTooLargeException.class);
    }
}
