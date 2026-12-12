package com.puruz.api.storage;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.UUID;

@Embeddable
public record StoredFile(
        @Column(name = "storage_provider", length = 16) String provider,
        @Column(name = "object_key", unique = true) UUID objectKey,
        @Column(name = "size_bytes") int sizeBytes,
        @Column(length = 64) String sha256
) {}
