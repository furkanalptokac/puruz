package com.puruz.api.storage;

import com.puruz.api.common.StorageUnavailableException;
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
public class VerifiedStorage {
    private static final Logger log = LoggerFactory.getLogger(VerifiedStorage.class);
    private final FileStorage files;

    public VerifiedStorage(FileStorage files) {
        this.files = files;
    }

    public byte[] read(StoredFile file) {
        if (!files.provider().equals(file.provider())) throw new StorageUnavailableException();
        byte[] data = files.read(file.objectKey(), file.sizeBytes());
        if (file.sizeBytes() != data.length || !file.sha256().equals(sha256(data))) {
            throw new StorageUnavailableException();
        }
        return data;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public StoredFile write(String mediaType, byte[] data) {
        StoredFile file = new StoredFile(files.provider(), UUID.randomUUID(), data.length, sha256(data));
        UUID key = file.objectKey();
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
        read(file);
        return file;
    }

    public static String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
