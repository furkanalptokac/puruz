package com.puruz.api.storage;

import com.puruz.api.common.StorageUnavailableException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.*;

class StorageCleanupTest {
    @Test
    void retriesFailedDeletionsAndContinuesWithTheNextFile() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        FileStorage files = mock(FileStorage.class);
        UUID failed = UUID.randomUUID();
        UUID removed = UUID.randomUUID();
        when(files.provider()).thenReturn("local");
        when(jdbc.queryForList(contains("storage_provider = ?"), eq(UUID.class), eq("local")))
                .thenReturn(List.of(failed, removed));
        doThrow(new StorageUnavailableException()).when(files).delete(failed);

        new StorageCleanup(jdbc, files).removeDeletedFiles();

        verify(files).delete(removed);
        verify(jdbc).update(startsWith("UPDATE storage_deletions"), eq(failed));
        verify(jdbc, never()).update(startsWith("DELETE"), eq(failed));
        verify(jdbc).update(startsWith("DELETE"), eq(removed));
    }
}
