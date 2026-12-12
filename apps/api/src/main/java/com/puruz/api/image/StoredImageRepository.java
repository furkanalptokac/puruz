package com.puruz.api.image;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface StoredImageRepository extends JpaRepository<StoredImage, UUID> {
    Optional<StoredImage> findByUserId(UUID userId);

    @Query("""
            select i from StoredImage i, BugReport r
            where i.reportId = r.id and r.id = :reportId and r.project.id = :projectId
            """)
    Optional<StoredImage> findScreenshot(UUID projectId, UUID reportId);
}
