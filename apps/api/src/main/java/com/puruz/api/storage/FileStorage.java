package com.puruz.api.storage;

import java.util.UUID;

/** Private objects use server-generated IDs, never client filenames. */
public interface FileStorage {
    String provider();

    void write(UUID key, String mediaType, byte[] data);

    byte[] read(UUID key, int expectedSize);

    void delete(UUID key);
}
