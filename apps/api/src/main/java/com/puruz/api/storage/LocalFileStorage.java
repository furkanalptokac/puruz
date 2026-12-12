package com.puruz.api.storage;

import com.puruz.api.common.StorageUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.FileAttribute;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.Set;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "puruz.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalFileStorage implements FileStorage {
    private final Path root;
    private final FileAttribute<?>[] permissions;

    public LocalFileStorage(@Value("${puruz.storage.local-path}") Path root) throws IOException {
        if (!root.isAbsolute()) throw new IllegalArgumentException("STORAGE_LOCAL_PATH must be absolute");
        if (root.getFileSystem().supportedFileAttributeViews().contains("posix")) {
            Files.createDirectories(root, PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rwx------")));
            permissions = new FileAttribute<?>[] { PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")) };
        } else {
            Files.createDirectories(root);
            permissions = new FileAttribute<?>[0];
        }
        if (!Files.isDirectory(root, LinkOption.NOFOLLOW_LINKS) || !Files.isWritable(root)) {
            throw new IOException("The private upload directory must be writable");
        }
        this.root = root;
    }

    @Override
    public String provider() { return "local"; }

    @Override
    public void write(UUID key, String mediaType, byte[] data) {
        // Only the committing database transaction can publish this fresh key.
        var options = Set.of(StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        try (var file = FileChannel.open(root.resolve(key.toString()), options, permissions)) {
            ByteBuffer buffer = ByteBuffer.wrap(data);
            while (buffer.hasRemaining()) file.write(buffer);
            file.force(true);
        } catch (IOException ex) {
            throw new StorageUnavailableException(ex);
        }
    }

    @Override
    public byte[] read(UUID key, int expectedSize) {
        try (var input = Files.newInputStream(root.resolve(key.toString()), LinkOption.NOFOLLOW_LINKS)) {
            return input.readNBytes(expectedSize + 1);
        } catch (IOException ex) {
            throw new StorageUnavailableException(ex);
        }
    }

    @Override
    public void delete(UUID key) {
        try {
            Files.deleteIfExists(root.resolve(key.toString()));
        } catch (IOException ex) {
            throw new StorageUnavailableException(ex);
        }
    }
}
