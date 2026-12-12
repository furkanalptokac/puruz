package com.puruz.api.storage;

import com.puruz.api.common.StorageUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@EnableScheduling
public class StorageCleanup {
    private static final Logger log = LoggerFactory.getLogger(StorageCleanup.class);
    private final JdbcTemplate jdbc;
    private final FileStorage files;

    public StorageCleanup(JdbcTemplate jdbc, FileStorage files) {
        this.jdbc = jdbc;
        this.files = files;
    }

    @Scheduled(fixedDelay = 30000)
    public void removeDeletedFiles() {
        var keys = jdbc.queryForList("""
                SELECT object_key FROM storage_deletions
                WHERE storage_provider = ? AND retry_at <= now()
                ORDER BY retry_at LIMIT 100
                """, UUID.class, files.provider());
        for (UUID key : keys) {
            try {
                files.delete(key);
                jdbc.update("DELETE FROM storage_deletions WHERE object_key = ?", key);
            } catch (StorageUnavailableException ex) {
                log.warn("Could not delete {} object {}. Will retry.", files.provider(), key);
                jdbc.update("UPDATE storage_deletions SET retry_at = now() + interval '5 minutes' WHERE object_key = ?", key);
            }
        }
    }
}
