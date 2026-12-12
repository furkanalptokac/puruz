package com.puruz.api.report;

import com.puruz.api.project.Project;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.Formula;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "bug_reports")
public class BugReport {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // List queries need only the presence of a screenshot, never its pixels.
    @Formula("exists (select 1 from stored_images i where i.report_id = id)")
    private boolean hasScreenshot;

    @Formula("exists (select 1 from report_recordings c where c.report_id = id)")
    private boolean hasRecording;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ReportStatus status = ReportStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ReportSeverity severity = ReportSeverity.MEDIUM;

    @Column(name = "page_url", length = 2048)
    private String pageUrl;

    @Column(name = "user_agent", length = 512)
    private String userAgent;

    @Column(name = "reporter_email", length = 255)
    private String reporterEmail;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private ReportDiagnostics diagnostics;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BugReport() {
        // Required by JPA
    }

    public BugReport(
            Project project,
            String title,
            String description,
            ReportSeverity severity,
            String pageUrl,
            String userAgent,
            String reporterEmail,
            ReportDiagnostics diagnostics
    ) {
        this.project = project;
        this.title = title;
        this.description = description;
        this.severity = severity != null ? severity : ReportSeverity.MEDIUM;
        this.pageUrl = pageUrl;
        this.userAgent = userAgent;
        this.reporterEmail = reporterEmail;
        this.diagnostics = diagnostics;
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

    public void updateStatus(ReportStatus newStatus) {
        this.status = newStatus;
    }

    public boolean hasRecording() { return hasRecording; }
    public boolean hasScreenshot() { return hasScreenshot; }
    public UUID getId() { return id; }
    public Project getProject() { return project; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public ReportStatus getStatus() { return status; }
    public ReportSeverity getSeverity() { return severity; }
    public String getPageUrl() { return pageUrl; }
    public String getUserAgent() { return userAgent; }
    public ReportDiagnostics getDiagnostics() { return diagnostics; }
    public String getReporterEmail() { return reporterEmail; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
