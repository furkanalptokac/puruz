# Private file storage

The API stores avatars, [report screenshots](screenshots.md) and [screen recordings](screen-recordings.md) on persistent local disk by default. No cloud account or extra process is required. PostgreSQL owns the relationships, MIME types, byte counts, SHA-256 digests and object keys. The dashboard and widget never receive storage credentials, object keys or public file URLs.

## Local setup

The [production stack](self-hosting.md) uses a named volume at `/var/lib/puruz/uploads`. With `pnpm dev:api`, the API runs on the host and Docker or Podman runs PostgreSQL. The default directory is `~/.puruz/uploads` under the home directory of the account running Java. Restarting the API or rebuilding the project leaves these files in place. To choose a different directory **before first startup**, use an absolute path in the server environment or root `.env`.

```dotenv
STORAGE_PROVIDER=local
STORAGE_LOCAL_PATH=/var/lib/puruz/uploads
```

Keep the directory outside the application, static asset paths and source control. Grant access only to the API account. New directories and objects use modes `0700` and `0600` on POSIX filesystems. Use a persistent volume if the API runs in a container. For example, merge this fragment into the Compose file that defines your API service.

```yaml
services:
  api:
    environment:
      STORAGE_PROVIDER: local
      STORAGE_LOCAL_PATH: /var/lib/puruz/uploads
    volumes:
      - puruz_uploads:/var/lib/puruz/uploads
volumes:
  puruz_uploads:
```

Mount the same volume on every API instance or use a shared bucket. Moving the directory, changing the service account or changing buckets requires copying the files first. An empty replacement directory leaves existing images unavailable.

## Optional S3-compatible storage

Create a dedicated private bucket. Block public access and grant the API only object read, write and delete permissions for this bucket. Keep credentials on the server. The API uses the [AWS SDK for Java](https://docs.aws.amazon.com/sdk-for-java/latest/developer-guide/credentials-chain.html) and its default credential chain when both explicit keys are empty.

```dotenv
STORAGE_PROVIDER=s3
STORAGE_S3_BUCKET=example-private-bucket
STORAGE_S3_REGION=eu-central-1
STORAGE_S3_ENDPOINT=
STORAGE_S3_PATH_STYLE=false
```

For an S3-compatible service, set `STORAGE_S3_ENDPOINT` to the provider's trusted HTTPS [service endpoint](https://docs.aws.amazon.com/sdk-for-java/latest/developer-guide/endpoint-config.html). Supply its signing region and enable `STORAGE_S3_PATH_STYLE=true` if the provider expects the bucket in the path. If you use static credentials, supply **both** `STORAGE_S3_ACCESS_KEY` and `STORAGE_S3_SECRET_KEY` via your secret manager or private environment. Leave them out of browser builds and Git. Restart the API after configuration changes.

## Upgrading existing installations

1. Stop older API instances. Take a PostgreSQL backup and check free space in the target store. Verify the destination before starting the upgraded API. A first startup with `s3` selected will copy eligible database images to that bucket.
2. Flyway V9 keeps V8 image bytes readable. The API migrates one locked row per transaction. It also converts supported inline avatars in `users.avatar_url` and leaves external URLs untouched. Each object has a new UUID. The API reads it back and checks the byte count and SHA-256 before clearing the old value in the same database transaction.
3. Read the startup log and check the counts below. If the store fails, unconverted images remain readable from PostgreSQL. Correct the configuration and restart to resume. Unsupported inline avatars stay in place until replaced or removed.

```sql
SELECT storage_provider, count(*) FROM stored_images GROUP BY storage_provider;
SELECT count(*) FROM users WHERE avatar_url ILIKE 'data:image/%';
SELECT count(*) FROM storage_deletions;
```

A null provider identifies a remaining V8 image. V10 stores recording metadata in `report_recordings`. The API refuses to start against a different provider while a file in either table still references the previous one. To switch, let the deletion queue drain, pause all writers, back up both stores, copy the objects under their existing UUIDs and verify each destination against `size_bytes` and `sha256` in both `stored_images` and `report_recordings`. Update `storage_provider` for the verified rows in a transaction, change the API configuration and restart. Keep the source until you have tested private reads. Changing the provider setting alone does not transfer files.

## Access and failure handling

- Screenshot and recording reads require the owning project's bearer token. The API checks ownership before reading any bytes and verifies the size and digest on every read. Missing or corrupt files return `503 STORAGE_UNAVAILABLE` without exposing paths or SDK errors. Reports without attachments can still be submitted.
- `PATCH /api/v1/users/me` accepts the existing `avatarUrl` data URLs. Use `keepAvatar: true` for name-only changes. This flag takes precedence over `avatarUrl`. Without it, a null or blank value removes the photo. Sign-in and session refresh can return a null photo during a storage outage.
- Failed transactions attempt to delete newly written objects. Replacing an avatar or deleting a user, report or project queues the old key in the same database transaction. The API checks for up to 100 committed deletions every 30 seconds and retries failed deletes after five minutes. A rollback leaves the original object intact.

## Backups and recovery

Pause writes and the deletion worker by stopping the API. Take a consistent backup of PostgreSQL **and** the upload directory or bucket. Restore both from the same point in time, including the pending deletion queue, before restarting. Restrict backup access and test a restore. Old backups and bucket versions can retain deleted files until their retention period expires.

A crash between writing a file and committing its database reference can leave an unreferenced object. With all writers stopped, compare UUIDs against `stored_images.object_key`, `report_recordings.object_key` and `storage_deletions.object_key`. Investigate discrepancies against the backups before removing anything. Monitor disk usage, storage errors and the deletion backlog.
