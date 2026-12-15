package com.puruz.api.report;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface BugReportRepository extends JpaRepository<BugReport, UUID> {

    @Query("""
            select r from BugReport r
            where r.project.id = :projectId
              and (:status is null or r.status = :status)
              and r.severity in :severity
              and (:terms = '' or function('report_matches', r.title, r.description, :terms) = true)
            order by r.createdAt desc, r.id desc
            """)
    Page<BugReport> search(UUID projectId, ReportStatus status, Set<ReportSeverity> severity, String terms, Pageable pageable);

    // Serialize transitions so concurrent edits record the actual previous status.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from BugReport r where r.id = :id and r.project.id = :projectId")
    Optional<BugReport> findForUpdate(UUID id, UUID projectId);

    boolean existsByIdAndProjectId(UUID id, UUID projectId);

    Optional<BugReport> findByIdAndProjectId(UUID id, UUID projectId);
}
