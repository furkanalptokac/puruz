package com.puruz.api.storage;

import com.puruz.api.common.StorageUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "puruz.storage.provider", havingValue = "s3")
public class S3FileStorage implements FileStorage, AutoCloseable {
    private final S3Client client;
    private final String bucket;

    public S3FileStorage(
            @Value("${puruz.storage.s3.bucket}") String bucket,
            @Value("${puruz.storage.s3.region}") String region,
            @Value("${puruz.storage.s3.endpoint}") String endpoint,
            @Value("${puruz.storage.s3.path-style}") boolean pathStyle,
            @Value("${puruz.storage.s3.access-key}") String accessKey,
            @Value("${puruz.storage.s3.secret-key}") String secretKey
    ) {
        if (bucket.isBlank() || region.isBlank()) {
            throw new IllegalArgumentException("S3 storage requires a bucket and region");
        }
        if (accessKey.isBlank() != secretKey.isBlank()) {
            throw new IllegalArgumentException("Set both S3 credentials or use the AWS credential chain");
        }
        this.bucket = bucket;
        var builder = S3Client.builder().region(Region.of(region))
                // Some compatible endpoints do not decode AWS streaming chunks.
                .serviceConfiguration(config -> config.pathStyleAccessEnabled(pathStyle).chunkedEncodingEnabled(false))
                .overrideConfiguration(config -> config.apiCallTimeout(Duration.ofSeconds(20))
                        .apiCallAttemptTimeout(Duration.ofSeconds(8)));
        if (!endpoint.isBlank()) builder.endpointOverride(URI.create(endpoint));
        if (!accessKey.isBlank()) {
            builder.credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey)));
        }
        client = builder.build();
    }

    @Override
    public String provider() { return "s3"; }

    @Override
    public void write(UUID key, String mediaType, byte[] data) {
        try {
            client.putObject(request -> request.bucket(bucket).key(key.toString()).contentType(mediaType),
                    RequestBody.fromBytes(data));
        } catch (SdkException ex) {
            throw new StorageUnavailableException(ex);
        }
    }

    @Override
    public byte[] read(UUID key, int expectedSize) {
        try (var input = client.getObject(request -> request.bucket(bucket).key(key.toString()))) {
            if (!Long.valueOf(expectedSize).equals(input.response().contentLength())) {
                input.abort();
                throw new StorageUnavailableException();
            }
            return input.readNBytes(expectedSize + 1);
        } catch (IOException | SdkException ex) {
            throw new StorageUnavailableException(ex);
        }
    }

    @Override
    public void delete(UUID key) {
        try {
            client.deleteObject(request -> request.bucket(bucket).key(key.toString()));
        } catch (SdkException ex) {
            throw new StorageUnavailableException(ex);
        }
    }

    @Override
    public void close() {
        client.close();
    }
}
