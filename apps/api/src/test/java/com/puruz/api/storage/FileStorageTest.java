package com.puruz.api.storage;

import com.puruz.api.common.StorageUnavailableException;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class FileStorageTest {
    private final UUID key = UUID.randomUUID();
    private final byte[] data = {10, 20, 30, 40};

    @Test
    void localFilesSurviveRestartsAndCannotBeOverwritten(@TempDir Path directory) throws IOException {
        Path root = directory.resolve("uploads");
        var first = new LocalFileStorage(root);
        assertEquals("local", first.provider());
        first.write(key, "image/png", data);
        assertThrows(StorageUnavailableException.class, () -> first.write(key, "image/png", new byte[]{1}));
        var second = new LocalFileStorage(root);
        assertArrayEquals(data, second.read(key, data.length));
        assertEquals(2, second.read(key, 1).length);
        second.delete(key);
        second.delete(key);
        assertThrows(StorageUnavailableException.class, () -> second.read(key, data.length));
        assertFalse(Files.exists(root.resolve(key.toString())));
    }

    @Test
    void localFilesCannotFollowSymlinksOutsideTheStore(@TempDir Path directory) throws IOException {
        var store = new LocalFileStorage(directory.resolve("uploads"));
        Path outside = Files.write(directory.resolve("private"), data);
        Files.createSymbolicLink(directory.resolve("uploads").resolve(key.toString()), outside);
        assertThrows(StorageUnavailableException.class, () -> store.read(key, data.length));
        assertThrows(StorageUnavailableException.class, () -> store.write(key, "image/png", data));
        store.delete(key);
        assertArrayEquals(data, Files.readAllBytes(outside));
    }

    @Test
    void rejectsIncompleteConfiguration() {
        assertThrows(IllegalArgumentException.class, () -> new LocalFileStorage(Path.of("relative")));
        assertThrows(IllegalArgumentException.class, () -> new S3FileStorage("", "auto", "", false, "", ""));
        assertThrows(IllegalArgumentException.class, () -> new S3FileStorage("bucket", "", "", false, "", ""));
        assertThrows(IllegalArgumentException.class, () -> new S3FileStorage("bucket", "auto", "", false, "one", ""));
    }

    @Test
    void signsPrivateRequestsAgainstAPathStyleS3Endpoint() throws IOException {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var object = new AtomicReference<byte[]>();
        server.createContext("/private-test/" + key, exchange -> {
            try (exchange) {
                var headers = exchange.getRequestHeaders();
                if (!headers.getFirst("Authorization").startsWith("AWS4-HMAC-SHA256 ")
                        || headers.containsKey("x-amz-acl")) {
                    exchange.sendResponseHeaders(403, -1);
                    return;
                }
                switch (exchange.getRequestMethod()) {
                    case "PUT" -> {
                        if (!"image/png".equals(headers.getFirst("Content-Type"))) {
                            exchange.sendResponseHeaders(400, -1);
                            return;
                        }
                        object.set(exchange.getRequestBody().readAllBytes());
                        exchange.sendResponseHeaders(200, -1);
                    }
                    case "GET" -> {
                        byte[] bytes = object.get();
                        if (bytes == null) {
                            exchange.sendResponseHeaders(404, -1);
                            return;
                        }
                        exchange.sendResponseHeaders(200, bytes.length);
                        exchange.getResponseBody().write(bytes);
                    }
                    case "DELETE" -> {
                        object.set(null);
                        exchange.sendResponseHeaders(204, -1);
                    }
                    default -> exchange.sendResponseHeaders(405, -1);
                }
            }
        });
        server.start();
        String endpoint = "http://127.0.0.1:" + server.getAddress().getPort();
        try (var store = new S3FileStorage("private-test", "auto", endpoint, true, "test", "test")) {
            assertEquals("s3", store.provider());
            store.write(key, "image/png", data);
            assertArrayEquals(data, object.get());
            assertArrayEquals(data, store.read(key, data.length));
            assertThrows(StorageUnavailableException.class, () -> store.read(key, 1));
            store.delete(key);
            assertNull(object.get());
            assertThrows(StorageUnavailableException.class, () -> store.read(key, data.length));
        } finally {
            server.stop(0);
        }
    }
}
