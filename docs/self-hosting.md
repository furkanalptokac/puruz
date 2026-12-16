# Self-host Pürüz

The production stack runs a Caddy web server, a Spring Boot API and PostgreSQL 16. Caddy serves the dashboard and the widget script, and forwards API requests to Spring. Visitors use one origin. Only the web port is published, on the host's loopback interface.

## Start the stack

Use a POSIX shell, Git, OpenSSL and either Docker Compose or [Podman with a Compose provider](development.md#choose-a-container-engine). Start your engine. A first build downloads base images and dependencies. You do not need Java, Node.js or a database on the host.

```sh
git clone https://github.com/furkanalptokac/puruz.git
cd puruz
./scripts/self-host.sh up
```

For Podman, use `CONTAINER_ENGINE=podman ./scripts/self-host.sh up` on first startup. The script saves the engine in `.env.production`. Use the same checkout and user for future commands. If a previous installation exists, restore its config before startup.

Open [the dashboard](http://localhost:8090), create your account and a project, then add your website's exact origin in **Project settings → General**. Check [database health](http://localhost:8090/actuator/health). The dashboard loads the API from its own origin. A successful check returns `UP`.

```sh
./scripts/self-host.sh ps
./scripts/self-host.sh logs --tail=100 api
./scripts/self-host.sh down
./scripts/self-host.sh up
```

The Compose project is `puruz-prod`. The database and uploads use separate named volumes. `down` leaves both intact. Removing volumes destroys data. Development uses a different database and the host's upload directory. No data moves automatically between engines or installations.

## Configure before exposing the service

Run `./scripts/self-host.sh init` to generate settings without starting the stack. Edit the resulting private `.env.production`, then run `./scripts/self-host.sh up`. Existing files are preserved. Keep the generated file in a private backup. Never share rendered Compose configuration or a container environment dump.

| Setting | Purpose |
| --- | --- |
| `CONTAINER_ENGINE` | Saved engine, either `docker` or `podman`. Keep the generated line unquoted. |
| `PURUZ_URL` | External origin, for example `https://bugs.example.org`, without a trailing slash. Used for dashboard CORS and verification links. |
| `PURUZ_HTTP_PORT` | Loopback port, initially `8090`. Update the origin too if you access this port directly. |
| `PURUZ_DB_PASSWORD` | Generated database password. Changing the file alone does not update an initialized database. |
| `PURUZ_JWT_SECRET` | Generated signing secret. Replacing it invalidates active sessions. |
| `STORAGE_PROVIDER` | Defaults to local storage in the uploads volume. Configure [private S3 storage](storage.md) before the first upload if needed. |

Optional [SMTP settings](email-verification.md), S3 credentials and [ingest limits](configuration.md) go in the same file. Exported shell variables can override Compose values. Use a clean shell. Keep development settings in `.env` separate.

### HTTPS and registration

Complete registration over loopback or an SSH tunnel before publishing. By default anyone who reaches the registration endpoint can create an account. Restrict registration at your external reverse proxy, rate-limit sign-in, and forward requests to `127.0.0.1:8090`. Keep the API and PostgreSQL ports private. For example, on a host already running Caddy with DNS pointing to it, use this site block after creating the account.

```text
bugs.example.org {
    @signup path /api/v1/auth/register*
    respond @signup 403
    reverse_proxy 127.0.0.1:8090
}
```

Set `PURUZ_URL=https://bugs.example.org` and rerun `up`. Verify that external sign-up is blocked. Allow at least 10400 KiB per request for recordings. The built-in proxy discards untrusted forwarded IPs. Behind another proxy, visitors can share an ingest limit. Apply per-client traffic limits at your public edge.

## Embed on a website

Choose **Install widget** in the dashboard. The web container serves the standalone script at `/puruz-widget.iife.js`. For a separate website, use an absolute URL for both the script and the API, as below. Replace the example host and key. No build tools are required on the website.

```html
<script
  src="https://bugs.example.org/puruz-widget.iife.js"
  data-project-key="YOUR_PUBLIC_KEY"
  data-api-url="https://bugs.example.org"
  defer
></script>
```

Submit a sample report from the allowed origin. Verify that it reaches the inbox. See [framework integrations](widget-integrations.md) for component options.

## Back up local storage

Pause writes at your proxy. Stop the API before copying both the database and files so that their contents match. Use a new backup directory outside the checkout. Keep the files encrypted and access-controlled. For S3, back up the private bucket in place of the uploads archive.

```sh
umask 077
backup=$(mktemp -d "$HOME/puruz-backup.XXXXXX")
cp .env.production "$backup/"
git rev-parse HEAD > "$backup/revision"
./scripts/self-host.sh stop web api
./scripts/self-host.sh exec -T postgres pg_dump -U puruz -Fc puruz > "$backup/database.dump"
./scripts/self-host.sh run --rm --no-deps -T --entrypoint tar api -C /var/lib/puruz/uploads -cf - . > "$backup/uploads.tar"
./scripts/self-host.sh start api web
```

Check each command's exit status. Confirm that the dump can be listed with `pg_restore -l` and the upload archive with `tar -tf`. Test a restore before relying on the backup.

## Restore or upgrade

Restore on a **fresh engine or host** with empty production volumes. A second checkout alone reuses the same Compose project. Use the backed-up revision and configuration. When changing engines, edit the saved engine after copying the file. Run the following with `backup` pointing to the private backup directory. Keep external access closed until the data is verified.

```sh
cp "$backup/.env.production" .env.production
docker compose --env-file .env.production -p puruz-prod -f docker-compose.prod.yml up -d postgres
./scripts/self-host.sh exec -T postgres pg_isready -h 127.0.0.1 -U puruz
```

Use `podman compose` in place of `docker compose` for Podman. Wait for PostgreSQL to accept connections before continuing.

```sh
./scripts/self-host.sh exec -T postgres pg_restore -U puruz -d puruz --exit-on-error --no-owner < "$backup/database.dump"
./scripts/self-host.sh run --rm --no-deps -T --build --entrypoint tar api -C /var/lib/puruz/uploads -xf - < "$backup/uploads.tar"
./scripts/self-host.sh up
```

Check the inbox and open a known attachment. For upgrades, back up first, check out the desired revision and run `./scripts/self-host.sh up`. Spring applies pending migrations during startup. If you must roll back a database change, restore the matching database, uploads and code together.
