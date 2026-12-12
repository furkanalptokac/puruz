package com.puruz.api.image;

import com.puruz.api.auth.AvatarService;
import com.puruz.api.common.BadRequestException;
import com.puruz.api.common.StorageUnavailableException;
import com.puruz.api.storage.FileStorage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.UUID;
import java.util.function.Consumer;

@Component
public class LegacyImageMigration implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(LegacyImageMigration.class);
    private final JdbcTemplate jdbc;
    private final TransactionTemplate transactions;
    private final StoredImageRepository images;
    private final ImageStorage storage;
    private final AvatarService avatars;
    private final FileStorage files;

    public LegacyImageMigration(JdbcTemplate jdbc, TransactionTemplate transactions, StoredImageRepository images,
                                ImageStorage storage, AvatarService avatars, FileStorage files) {
        this.jdbc = jdbc;
        this.transactions = transactions;
        this.images = images;
        this.storage = storage;
        this.avatars = avatars;
        this.files = files;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (Boolean.TRUE.equals(jdbc.queryForObject(
                """
                SELECT EXISTS (SELECT 1 FROM stored_images WHERE storage_provider <> ?)
                    OR EXISTS (SELECT 1 FROM report_recordings WHERE storage_provider <> ?)
                """, Boolean.class, files.provider(), files.provider()))) {
            throw new IllegalStateException("Existing files use another provider. See docs/storage.md before switching.");
        }
        log.info("Private file storage provider: {}", files.provider());
        try {
            migrate("""
                    SELECT image_id FROM stored_images WHERE content IS NOT NULL
                    AND (?::uuid IS NULL OR image_id > ?) ORDER BY image_id LIMIT 100
                    """, this::migrateImage);
            migrate("""
                    SELECT id FROM users WHERE avatar_url ILIKE 'data:image/%'
                    AND (?::uuid IS NULL OR id > ?) ORDER BY id LIMIT 100
                    """, this::migrateAvatar);
        } catch (StorageUnavailableException ex) {
            log.warn("Image migration paused. Legacy data remains readable. Restore storage and restart to retry.");
        }
    }

    // Page over IDs only. Each locked row gets its own transaction and verified copy.
    private void migrate(String query, Consumer<UUID> migrateRow) {
        UUID cursor = null;
        while (true) {
            var ids = jdbc.queryForList(query, UUID.class, cursor, cursor);
            if (ids.isEmpty()) return;
            for (UUID id : ids) {
                try {
                    transactions.executeWithoutResult(status -> migrateRow.accept(id));
                } catch (BadRequestException ex) {
                    log.warn("Kept an unsupported inline profile photo for user {}", id);
                }
                cursor = id;
            }
        }
    }

    private void migrateImage(UUID id) {
        images.lockLegacyImage(id).ifPresent(image ->
                storage.write(image, image.getMediaType(), image.getLegacyContent()));
    }

    private void migrateAvatar(UUID id) {
        var values = jdbc.queryForList("""
                SELECT avatar_url FROM users WHERE id = ? AND avatar_url ILIKE 'data:image/%' FOR UPDATE
                """, String.class, id);
        if (values.isEmpty() || images.findByUserId(id).isPresent()) return;
        avatars.storeInline(id, values.getFirst());
        jdbc.update("UPDATE users SET avatar_url = NULL WHERE id = ?", id);
    }
}
