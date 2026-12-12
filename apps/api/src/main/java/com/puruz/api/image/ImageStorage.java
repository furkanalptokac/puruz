package com.puruz.api.image;

import com.puruz.api.common.StorageUnavailableException;
import com.puruz.api.storage.FileStorage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class ImageStorage {
    private static final Logger log = LoggerFactory.getLogger(ImageStorage.class);
    private final FileStorage files;

    public ImageStorage(FileStorage files) {
        this.files = files;
    }

    public byte[] read(StoredImage image) {
        if (image.getLegacyContent() != null) return image.getLegacyContent();
        if (!files.provider().equals(image.getProvider())) throw new StorageUnavailableException();
        return verifiedRead(image.getObjectKey(), image.getSizeBytes(), image.getSha256());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void write(StoredImage image, String mediaType, byte[] data) {
        String hash = sha256(data);
        if (hash.equals(image.getSha256()) && mediaType.equals(image.getMediaType())
                && files.provider().equals(image.getProvider())) return;

        UUID key = UUID.randomUUID();
        // A database rollback cannot undo a filesystem or S3 write.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_ROLLED_BACK) return;
                try {
                    files.delete(key);
                } catch (StorageUnavailableException ex) {
                    log.warn("Could not remove uncommitted {} object {}", files.provider(), key);
                }
            }
        });
        files.write(key, mediaType, data);
        verifiedRead(key, data.length, hash);
        image.attach(mediaType, files.provider(), key, data.length, hash);
    }

    private byte[] verifiedRead(UUID key, int size, String hash) {
        byte[] data = files.read(key, size);
        if (size != data.length || !hash.equals(sha256(data))) throw new StorageUnavailableException();
        return data;
    }

    private static String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
