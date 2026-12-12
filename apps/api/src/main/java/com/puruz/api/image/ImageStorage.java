package com.puruz.api.image;

import com.puruz.api.storage.VerifiedStorage;
import org.springframework.stereotype.Service;

@Service
public class ImageStorage {
    private final VerifiedStorage storage;

    public ImageStorage(VerifiedStorage storage) {
        this.storage = storage;
    }

    public byte[] read(StoredImage image) {
        if (image.getLegacyContent() != null) return image.getLegacyContent();
        return storage.read(image.getFile());
    }

    public void write(StoredImage image, String mediaType, byte[] data) {
        if (image.getFile() != null && mediaType.equals(image.getMediaType())
                && image.getFile().sha256().equals(VerifiedStorage.sha256(data))) return;
        image.attach(mediaType, storage.write(mediaType, data));
    }
}
