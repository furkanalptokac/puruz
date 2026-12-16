<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/logo-horizontal-dark.svg" />
    <img alt="Pürüz" src="./docs/assets/logo-horizontal-light.svg" height="64" />
  </picture>
  <p><strong>A self-hosted bug report widget and triage dashboard.</strong></p>
  <p>
    <a href="#quick-start">Quick start</a> ·
    <a href="./docs/widget-integrations.md">Widget integrations</a> ·
    <a href="./docs/api.md">API reference</a> ·
    <a href="https://furkanalptokac.github.io/puruz/">Documentation site</a>
  </p>
</div>

Pürüz lets people report a bug without leaving your website. They can attach a screenshot or a short silent recording and review the technical details they share. You can search reports, change their status and leave private notes in the dashboard.

![Dashboard showing a high-priority checkout report, its status and browser details](docs/assets/dashboard.png)

## Quick start

Use Java 21, Maven 3.9+, Node.js 24, pnpm 10.29.2 and either Docker or Podman with Compose. Start your engine, then run the following in a new checkout. Keep your existing `.env` if you have one.

```bash
git clone https://github.com/furkanalptokac/puruz.git
cd puruz
cp .env.example .env
# For Podman, set CONTAINER_ENGINE=podman in .env.
pnpm install --frozen-lockfile
pnpm dev
```

1. Open the [dashboard](http://localhost:5173/), register and create a project.
2. Allow `http://localhost:5174` as a site origin. Choose **Install widget** and copy the public project key.
3. Replace `YOUR_PUBLIC_KEY` in `http://localhost:5174/demo/index.html?key=YOUR_PUBLIC_KEY` and open it in your browser.
4. Submit a report from the demo, then refresh the inbox. Press `?` in the dashboard for keyboard shortcuts.

`pnpm dev` runs PostgreSQL in a container and starts the API and both Vite servers on the host. It reuses running services. Ctrl+C stops the apps it launched. Use `pnpm db:down` to stop PostgreSQL. See [local development](docs/development.md) for individual commands and logs.

## Embed the widget

![A visitor reporting the same checkout problem from a pricing page](docs/assets/widget.png)

Run `pnpm build:widget` and serve `packages/widget/dist/puruz-widget.iife.js` from your site's public directory. Replace the public key and API origin below, then add the tag before `</body>`.

```html
<script
  src="/puruz-widget.iife.js"
  data-project-key="YOUR_PUBLIC_KEY"
  data-api-url="https://api.example.org"
  defer
></script>
```

For React, Vue, Angular or Svelte, run `pnpm build:integrations` and follow the [local package instructions](docs/widget-integrations.md). The dashboard also generates examples for Next.js, Nuxt and SvelteKit. The packages are not yet published to npm.

## Guides

| I want to… | Read |
| --- | --- |
| Try the complete workflow | [Your first report](docs/quickstart.md) |
| Configure site access, language and appearance | [Widget settings](docs/widget-language.md) · [Dashboard preferences](docs/dashboard-language.md) |
| Understand what visitors share | [Diagnostics](docs/report-diagnostics.md) · [Screenshots](docs/screenshots.md) · [Recordings](docs/screen-recordings.md) |
| Filter reports and track changes | [Triage, private comments and history](docs/triage.md) |
| Configure the API and protect uploads | [Configuration](docs/configuration.md) · [Storage and backups](docs/storage.md) · [Email verification](docs/email-verification.md) |
| Integrate with the API | [REST reference](docs/api.md) · [Postman collection](docs/postman/Puruz.postman_collection.json) |

## Data and access

The widget's public key can read public widget settings and submit reports. Dashboard routes require the project owner's access token. Keep tokens, database passwords, SMTP credentials and storage secrets out of browser code. Set a unique `JWT_SECRET` and review [the environment template](.env.example) before using real data.

PostgreSQL stores reports and file metadata. The API saves uploads in `~/.puruz/uploads` by default, with optional private S3 storage. Back up both the database and the files.

## Development

| Path | Purpose |
| --- | --- |
| `apps/api` | Spring Boot REST API, Flyway migrations and PostgreSQL |
| `apps/web` | React and TypeScript dashboard |
| `packages/widget` | Framework-free widget and demo |
| `packages/{react,vue,angular,svelte}` | Framework adapters |
| `docs` and `apps/docs` | Markdown guides and the Docusaurus site |

Run `pnpm docs:dev` to read the [local documentation](http://localhost:3000/puruz/). Run `pnpm docs:build` to check the production site. The Markdown guides above are available directly in this repository before the first Pages deployment.

See [Contributing](CONTRIBUTING.md) for the pull request process and [development checks](docs/contributing.md) for test commands. Report vulnerabilities privately through the [security policy](SECURITY.md).

## License

[MIT](LICENSE)
