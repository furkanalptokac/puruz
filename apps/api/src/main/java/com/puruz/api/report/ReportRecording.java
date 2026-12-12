package com.puruz.api.report;

import com.puruz.api.storage.StoredFile;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "report_recordings")
public class ReportRecording {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "recording_id")
    private UUID id;

    @Column(name = "report_id", nullable = false, unique = true, updatable = false)
    private UUID reportId;

    @Embedded
    private StoredFile file;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected ReportRecording() {}

    ReportRecording(UUID reportId, StoredFile file) {
        this.reportId = reportId;
        this.file = file;
    }

    StoredFile getFile() { return file; }
}
