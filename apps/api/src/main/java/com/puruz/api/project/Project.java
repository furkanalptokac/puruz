package com.puruz.api.project;

import com.puruz.api.auth.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "projects")
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "public_key", nullable = false, unique = true, length = 64)
    private String publicKey;

    @Column(name = "allowed_origins", columnDefinition = "TEXT")
    private String allowedOrigins;

    @Column(name = "widget_language", nullable = false, length = 4)
    private String widgetLanguage = "auto";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Project() {
        // Required by JPA
    }

    public Project(User owner, String name, String publicKey, String allowedOrigins) {
        this.owner = owner;
        this.name = name;
        this.publicKey = publicKey;
        this.allowedOrigins = allowedOrigins;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public User getOwner() { return owner; }
    public String getName() { return name; }
    public String getPublicKey() { return publicKey; }
    public String getAllowedOrigins() { return allowedOrigins; }
    public String getWidgetLanguage() { return widgetLanguage; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void updateDetails(String name, String allowedOrigins, String widgetLanguage) {
        this.name = name;
        this.allowedOrigins = allowedOrigins;
        if (widgetLanguage != null) {
            this.widgetLanguage = widgetLanguage;
        }
    }

    public void rotatePublicKey(String newPublicKey) {
        this.publicKey = newPublicKey;
    }
}
