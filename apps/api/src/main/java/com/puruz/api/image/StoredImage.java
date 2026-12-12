package com.puruz.api.image;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "stored_images")
public class StoredImage {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "image_id")
    private UUID id;

    @Column(name = "user_id", updatable = false, unique = true)
    private UUID userId;

    @Column(name = "report_id", updatable = false, unique = true)
    private UUID reportId;

    @Column(name = "media_type", nullable = false, length = 32)
    private String mediaType;

    @Column(columnDefinition = "bytea")
    private byte[] content;

    @Column(name = "storage_provider", length = 16)
    private String provider;

    @Column(name = "object_key", unique = true)
    private UUID objectKey;

    @Column(name = "size_bytes")
    private Integer sizeBytes;

    @Column(length = 64)
    private String sha256;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected StoredImage() {}

    public static StoredImage avatar(UUID userId) {
        StoredImage image = new StoredImage();
        image.userId = userId;
        return image;
    }

    public static StoredImage screenshot(UUID reportId) {
        StoredImage image = new StoredImage();
        image.reportId = reportId;
        return image;
    }

    void attach(String mediaType, String provider, UUID key, int size, String sha256) {
        this.mediaType = mediaType;
        this.provider = provider;
        this.objectKey = key;
        this.sizeBytes = size;
        this.sha256 = sha256;
        this.content = null;
    }

    public String getMediaType() { return mediaType; }
    byte[] getLegacyContent() { return content; }
    String getProvider() { return provider; }
    UUID getObjectKey() { return objectKey; }
    int getSizeBytes() { return sizeBytes; }
    String getSha256() { return sha256; }
}
