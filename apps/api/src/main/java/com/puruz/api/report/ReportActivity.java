package com.puruz.api.report;

import com.puruz.api.auth.User;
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

    @Column(columnDefinition = "TEXT", updatable = false)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(name = "from_status", length = 32, updatable = false)
    private ReportStatus fromStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", length = 32, updatable = false)
    private ReportStatus toStatus;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ReportActivity() {}

    ReportActivity(UUID reportId, User actor, String body) {
        this.reportId = reportId;
        this.actor = actor;
        this.body = body;
        this.createdAt = Instant.now();
    }

    static ReportActivity transition(UUID reportId, User actor, ReportStatus from, ReportStatus to) {
        ReportActivity event = new ReportActivity(reportId, actor, null);
        event.fromStatus = from;
        event.toStatus = to;
        return event;
    }

    public ReportStatus getFromStatus() { return fromStatus; }
    public ReportStatus getToStatus() { return toStatus; }
    public UUID getId() { return id; }
    public String getAuthor() { return actor.getDisplayName(); }
    public String getBody() { return body; }
    public Instant getCreatedAt() { return createdAt; }
}
