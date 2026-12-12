package com.puruz.api.image;

import com.puruz.api.common.StorageUnavailableException;
import com.puruz.api.storage.FileStorage;
import com.puruz.api.storage.LocalFileStorage;
import com.puruz.api.storage.StoredFile;
import com.puruz.api.storage.VerifiedStorage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ImageStorageTest {
    private final StoredImage image = StoredImage.avatar(UUID.randomUUID());
    private final byte[] data = {1, 2, 3};

    @BeforeEach
    void start() {
        TransactionSynchronizationManager.initSynchronization();
    }

    @AfterEach
    void finish() {
        TransactionSynchronizationManager.clearSynchronization();
    }

    @Test
    void verifiesLegacyContentBeforeClearingItAndRetainsItWhenVerificationFails() {
        var files = mock(FileStorage.class);
        var storage = new ImageStorage(new VerifiedStorage(files));
        ReflectionTestUtils.setField(image, "content", data);
        when(files.provider()).thenReturn("local");
        when(files.read(any(), eq(data.length))).thenReturn(new byte[]{3, 2, 1});
        assertThrows(StorageUnavailableException.class, () -> storage.write(image, "image/png", data));
        assertNull(image.getFile());
        assertArrayEquals(data, storage.read(image));
        complete(TransactionSynchronization.STATUS_ROLLED_BACK);
        verify(files).delete(any());
    }

    @Test
    void checksStoredSizeAndHashAndNeverRewritesAnUnchangedAvatar(@TempDir Path directory) throws IOException {
        var storage = new ImageStorage(new VerifiedStorage(new LocalFileStorage(directory)));
        storage.write(image, "image/png", data);
        UUID key = image.getFile().objectKey();
        storage.write(image, "image/png", data);
        assertEquals(key, image.getFile().objectKey());
        complete(TransactionSynchronization.STATUS_COMMITTED);
        assertArrayEquals(data, storage.read(image));
        Files.write(directory.resolve(key.toString()), new byte[]{3, 2, 1});
        assertThrows(StorageUnavailableException.class, () -> storage.read(image));
        Files.write(directory.resolve(key.toString()), new byte[]{1, 2, 3, 4});
        assertThrows(StorageUnavailableException.class, () -> storage.read(image));
    }

    @Test
    void rollbackRemovesOnlyTheNewFile(@TempDir Path directory) throws IOException {
        var storage = new ImageStorage(new VerifiedStorage(new LocalFileStorage(directory)));
        storage.write(image, "image/png", data);
        UUID original = image.getFile().objectKey();
        complete(TransactionSynchronization.STATUS_COMMITTED);
        TransactionSynchronizationManager.clearSynchronization();
        TransactionSynchronizationManager.initSynchronization();
        storage.write(image, "image/png", new byte[]{3, 2, 1});
        complete(TransactionSynchronization.STATUS_ROLLED_BACK);
        assertTrue(Files.exists(directory.resolve(original.toString())));
        assertFalse(Files.exists(directory.resolve(image.getFile().objectKey().toString())));
    }

    @Test
    void neverReadsAKeyFromAnotherProvider() {
        var files = mock(FileStorage.class);
        when(files.provider()).thenReturn("s3");
        image.attach("image/png", new StoredFile("local", UUID.randomUUID(), 3, "a".repeat(64)));
        assertThrows(StorageUnavailableException.class, () -> new ImageStorage(new VerifiedStorage(files)).read(image));
        verify(files, never()).read(any(), anyInt());
    }

    private void complete(int status) {
        TransactionSynchronizationManager.getSynchronizations().forEach(sync -> sync.afterCompletion(status));
    }
}
