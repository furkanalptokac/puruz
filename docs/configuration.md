# Configuration

For a container installation, use the [self-hosting guide](self-hosting.md) and its generated `.env.production`. The settings below describe local development.

Copy the [environment template](https://github.com/furkanalptokac/puruz/blob/main/.env.example) to `.env` in the repository root for local development. Keep it out of version control. Restart the affected services after changes. Vite includes browser settings in production bundles at build time.

## Connections

| Setting | Local default | Purpose |
| --- | --- | --- |
| `CONTAINER_ENGINE` | `docker` | Development engine, either `docker` or `podman` |
| `SERVER_PORT` | `8080` | Spring API port |
| `VITE_API_BASE_URL` | `http://localhost:8080` | API origin used by the dashboard |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated dashboard origins |
| `POSTGRES_DB`, `POSTGRES_USER` | `puruz` | Local database and login |
| `POSTGRES_PORT` | `5432` | PostgreSQL port on the host |
| `POSTGRES_VOLUME_NAME` | `puruz_pgdata` | Named volume for local PostgreSQL data |

The root Compose file runs PostgreSQL. The API runs on the host. If the API runs on another host or in a container, configure `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` for its PostgreSQL connection. The `POSTGRES_PASSWORD` example is for local development only.

## Access and traffic

Set a random `JWT_SECRET` on the server. Generate a value with `openssl rand -hex 48` and keep it outside Git. Use HTTPS for the dashboard, API and widget host. Configure the dashboard origin separately from each project's [allowed widget sites](widget-language.md#site-access).

`RATE_LIMIT_INGEST_MAX_REQUESTS` defaults to 30 per `RATE_LIMIT_INGEST_WINDOW_SECONDS` (60 seconds) for a project key and client IP. If you use a reverse proxy, overwrite untrusted forwarded IP headers. Allow multipart requests up to 10400 KiB for screen recordings.

## Files and email

- [Private file storage](storage.md) covers `STORAGE_PROVIDER`, the local upload path and optional S3 settings. Back up the database and uploaded files together.
- [Email verification](email-verification.md) covers SMTP and `PUBLIC_WEB_URL`. Outgoing email is used to confirm a change of sign-in address.
- [PostgreSQL integration tests](triage.md#postgresql-integration-tests) use a separate disposable database. Keep `PURUZ_TEST_POSTGRES_URL` unset in running installations.
