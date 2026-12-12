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
import org.hibernate.annotations.DynamicUpdate;

import java.time.Instant;
import java.util.UUID;

@Entity
@DynamicUpdate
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

    @Column(name = "widget_theme", nullable = false, length = 5)
    private String widgetTheme = "light";

    @Column(name = "widget_accent_color", nullable = false, length = 7)
    private String widgetAccentColor = "#17191d";

    @Column(name = "widget_position", nullable = false, length = 12)
    private String widgetPosition = "bottom-right";

    @Column(name = "widget_button_label", nullable = false, length = 80)
    private String widgetButtonLabel = "";

    @Column(name = "widget_icon_only", nullable = false)
    private boolean widgetIconOnly;

    @Column(name = "capture_console_errors", nullable = false)
    private boolean captureConsoleErrors;

    @Column(name = "capture_network_errors", nullable = false)
    private boolean captureNetworkErrors;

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
    public String getWidgetTheme() { return widgetTheme; }
    public String getWidgetAccentColor() { return widgetAccentColor; }
    public String getWidgetPosition() { return widgetPosition; }
    public String getWidgetButtonLabel() { return widgetButtonLabel; }
    public boolean isWidgetIconOnly() { return widgetIconOnly; }
    public boolean isCaptureConsoleErrors() { return captureConsoleErrors; }
    public boolean isCaptureNetworkErrors() { return captureNetworkErrors; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void updateDetails(String name, String allowedOrigins, String widgetLanguage) {
        this.name = name;
        this.allowedOrigins = allowedOrigins;
        if (widgetLanguage != null) {
            this.widgetLanguage = widgetLanguage;
        }
    }

    public void updateWidgetSettings(String language, String theme, String accentColor, String position,
                                     String buttonLabel, Boolean iconOnly) {
        this.widgetLanguage = language;
        this.widgetTheme = theme;
        this.widgetAccentColor = accentColor;
        this.widgetPosition = position;
        this.widgetButtonLabel = buttonLabel.strip();
        if (iconOnly != null) {
            this.widgetIconOnly = iconOnly;
        }
    }

    public void updateDiagnosticSettings(Boolean consoleErrors, Boolean networkErrors) {
        if (consoleErrors != null) captureConsoleErrors = consoleErrors;
        if (networkErrors != null) captureNetworkErrors = networkErrors;
    }

    public void rotatePublicKey(String newPublicKey) {
        this.publicKey = newPublicKey;
    }
}
