# Pürüz

> Open-source, self-hostable bug report & feedback widget with a triage dashboard — built with **Java 21 + Spring Boot 3**, **PostgreSQL**, and **React**.

Drop a single `<script>` tag into any web app to let testers and users submit bug reports (message, page URL, browser info, severity) straight into your self-hosted dashboard.

## Architecture

```text
puruz/
├── apps/
│   ├── api/              # Java 21 + Spring Boot 3 REST API (PostgreSQL + Flyway)
│   └── web/              # React + Vite + TypeScript dashboard
├── packages/
│   └── widget/           # Lightweight embeddable "Report a Bug" widget
└── docker-compose.yml
```

## Planned Features

- **Embeddable Widget**: One-line script to collect bug reports from any site.
- **Project API Keys**: Public ingest endpoint protected per project with rate limiting.
- **Dashboard**: Filter, search, triage (`OPEN` → `IN_PROGRESS` → `RESOLVED`), and add notes.
- **Authentication**: User accounts and project ownership with Spring Security + JWT.
- **Self-Hostable**: Spin up locally or in production with Docker Compose.

## Local Development (Quick Start)

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL + Spring Boot API with auto-reload in one command:
   ```bash
   pnpm dev:api
   ```
3. Import [`docs/postman/Puruz.postman_collection.json`](./docs/postman/Puruz.postman_collection.json) into Postman to test endpoints (`Register`/`Login` automatically saves `{{accessToken}}`).

## License

MIT — see [LICENSE](./LICENSE).
