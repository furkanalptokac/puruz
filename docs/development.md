# Local development

Use Java 21, Maven 3.9+, Node.js 20+, pnpm 10+ and Docker with Compose. From the repository root, copy `.env.example` to `.env` if you do not already have one. Run `pnpm install` once, then start Docker and run

```sh
pnpm dev
```

The command checks the ports, starts PostgreSQL and Spring Boot through the existing API runner, and waits for a healthy database connection before launching both Vite servers. Logs from newly started services share the terminal. Java auto-reload stays enabled.

Each line includes the local time and a service label. In color terminals, warnings appear in yellow and errors in red. The default view skips routine build and framework startup messages. Run `pnpm dev --verbose` for detailed Maven, Spring Boot and Vite output. Use `NO_COLOR=1 pnpm dev` for plain text. Redirected output is always plain text.

| Service | Default URL | Individual command |
| --- | --- | --- |
| Dashboard | http://localhost:5173/ | `pnpm dev:web` |
| Widget demo | http://localhost:5174/demo/index.html | `pnpm dev:widget` |
| API health | http://localhost:8080/actuator/health | `pnpm dev:api` |

To submit reports from the demo, allow `http://localhost:5174` in the project's origins and append `?key=YOUR_PUBLIC_PROJECT_KEY` to the demo URL. If you change `SERVER_PORT`, update the dashboard's `VITE_API_BASE_URL` in the root `.env` and append `&api=http://localhost:YOUR_PORT` to the demo URL.

Running services keep their original terminals. If all three apps are already running, the command prints the links and exits. If another application occupies a required port, free that port before retrying.

Press **Ctrl+C** to stop only the apps started by this command. PostgreSQL stays running. Use `pnpm db:down` when you are finished with the database.
