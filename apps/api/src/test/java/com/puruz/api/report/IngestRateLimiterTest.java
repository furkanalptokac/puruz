package com.puruz.api.report;

import com.puruz.api.common.RateLimitExceededException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class IngestRateLimiterTest {

    private static final class MutableClock extends Clock {
        private Instant current;

        MutableClock(Instant start) {
            this.current = start;
        }

        void advanceSeconds(long seconds) {
            this.current = this.current.plusSeconds(seconds);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current;
        }
    }

    @Test
    void checkAllowed_blocksAfterMaxRequestsWithinWindowAndRecoversAfterExpiry() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-12T10:00:00Z"));
        IngestRateLimiter limiter = new IngestRateLimiter(2, 60, clock);

        assertDoesNotThrow(() -> limiter.checkAllowed("1.2.3.4", "pk_abc"));
        assertDoesNotThrow(() -> limiter.checkAllowed("1.2.3.4", "pk_abc"));

        RateLimitExceededException ex = assertThrows(
                RateLimitExceededException.class,
                () -> limiter.checkAllowed("1.2.3.4", "pk_abc")
        );
        assertTrue(ex.getRetryAfterSeconds() >= 1);

        // Separate IP or project key has its own independent bucket
        assertDoesNotThrow(() -> limiter.checkAllowed("5.6.7.8", "pk_abc"));
        assertDoesNotThrow(() -> limiter.checkAllowed("1.2.3.4", "pk_other"));

        // After the 60s sliding window passes, requests are allowed again
        clock.advanceSeconds(61);
        assertDoesNotThrow(() -> limiter.checkAllowed("1.2.3.4", "pk_abc"));
    }
}
