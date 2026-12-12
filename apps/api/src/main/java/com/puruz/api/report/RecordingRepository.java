package com.puruz.api.report;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface RecordingRepository extends JpaRepository<ReportRecording, UUID> {
    @Query("""
            select c from ReportRecording c, BugReport r
            where c.reportId = r.id and r.id = :reportId and r.project.id = :projectId
            """)
    Optional<ReportRecording> findForProject(UUID projectId, UUID reportId);
}
