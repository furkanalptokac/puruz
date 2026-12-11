package com.puruz.api.report;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface BugReportRepository extends JpaRepository<BugReport, UUID> {
    Page<BugReport> findAllByProjectIdOrderByCreatedAtDesc(UUID projectId, Pageable pageable);
    Page<BugReport> findAllByProjectIdAndStatusOrderByCreatedAtDesc(
            UUID projectId,
            ReportStatus status,
            Pageable pageable
    );
    Optional<BugReport> findByIdAndProjectId(UUID id, UUID projectId);
}
