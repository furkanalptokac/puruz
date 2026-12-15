package com.puruz.api.report;

import com.puruz.api.auth.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "report_activity")
public class ReportActivity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "report_id", nullable = false, updatable = false)
    private UUID reportId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "actor_id", nullable = false, updatable = false)
    private User actor;

    @Column(nullable = false, columnDefinition = "TEXT", updatable = false)
    private String body;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ReportActivity() {}

    ReportActivity(UUID reportId, User actor, String body) {
        this.reportId = reportId;
        this.actor = actor;
        this.body = body;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getAuthor() { return actor.getDisplayName(); }
    public String getBody() { return body; }
    public Instant getCreatedAt() { return createdAt; }
}
