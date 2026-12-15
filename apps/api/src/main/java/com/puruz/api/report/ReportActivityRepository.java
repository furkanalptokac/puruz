package com.puruz.api.report;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ReportActivityRepository extends JpaRepository<ReportActivity, UUID> {
    @EntityGraph(attributePaths = "actor")
    Page<ReportActivity> findByReportIdOrderByCreatedAtDescIdDesc(UUID reportId, Pageable pageable);
}
