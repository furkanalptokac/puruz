package com.puruz.api.report;

import com.puruz.api.common.RateLimitExceededException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding-window rate limiter protecting the public widget ingest endpoint
 * against spam bursts per (client IP + project key) bucket.
 */
@Component
public class IngestRateLimiter {

    private static final int MAX_TRACKED_BUCKETS = 10_000;

    private final int maxRequests;
    private final long windowSeconds;
    private final Clock clock;
    private final Map<String, Deque<Instant>> buckets = new ConcurrentHashMap<>();

    @Autowired
    public IngestRateLimiter(
            @Value("${puruz.rate-limit.ingest-max-requests:30}") int maxRequests,
            @Value("${puruz.rate-limit.ingest-window-seconds:60}") long windowSeconds
    ) {
        this(maxRequests, windowSeconds, Clock.systemUTC());
    }

    IngestRateLimiter(int maxRequests, long windowSeconds, Clock clock) {
        this.maxRequests = Math.max(1, maxRequests);
        this.windowSeconds = Math.max(1L, windowSeconds);
        this.clock = clock;
    }

    public void checkAllowed(String clientIp, String projectKey) {
        Instant now = clock.instant();
        Instant cutoff = now.minusSeconds(windowSeconds);

        if (buckets.size() > MAX_TRACKED_BUCKETS) {
            evictStaleBuckets(cutoff);
        }

        String normalizedIp = (clientIp == null || clientIp.isBlank()) ? "unknown" : clientIp.trim();
        String normalizedKey = (projectKey == null || projectKey.isBlank()) ? "missing" : projectKey.trim();
        String bucketKey = normalizedIp + "|" + normalizedKey;

        Deque<Instant> timestamps = buckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());

        synchronized (timestamps) {
            while (!timestamps.isEmpty() && !timestamps.peekFirst().isAfter(cutoff)) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= maxRequests) {
                Instant oldest = timestamps.peekFirst();
                long retryAfter = oldest != null
                        ? Math.max(1L, Duration.between(now, oldest.plusSeconds(windowSeconds)).toSeconds() + 1)
                        : windowSeconds;
                throw new RateLimitExceededException(
                        "Too many bug reports submitted. Please try again in a moment.",
                        retryAfter
                );
            }

            timestamps.addLast(now);
        }
    }

    private void evictStaleBuckets(Instant cutoff) {
        buckets.entrySet().removeIf(entry -> {
            Deque<Instant> deque = entry.getValue();
            synchronized (deque) {
                while (!deque.isEmpty() && !deque.peekFirst().isAfter(cutoff)) {
                    deque.pollFirst();
                }
                return deque.isEmpty();
            }
        });
    }
}
