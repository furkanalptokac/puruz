# Contributing

Read the [pull request guide](https://github.com/furkanalptokac/puruz/blob/main/CONTRIBUTING.md). Use [private reporting](https://github.com/furkanalptokac/puruz/blob/main/SECURITY.md) for security issues.

Start with [local development](development.md). Keep code, commit messages and documentation in English. Add tests for the behavior you change. Update the root README and the relevant guide together. For HTTP changes, update the [API reference](api.md) and Postman collection.

## Run checks

```bash
pnpm test:api
node --test scripts/dev-log.test.mjs scripts/database.test.mjs
pnpm --filter @puruz/web test
pnpm --filter @puruz/widget test
pnpm test:integrations
pnpm build:web
pnpm docs:build
node --test apps/docs/test/build.test.mjs
```

CI uses Java 21 and a PostgreSQL 16 service for the API, including the [database-backed tests](triage.md#postgresql-integration-tests). The adapter tests build the widget, React, Vue, Angular and Svelte packages. Use Node.js 24 and the pnpm version in `package.json` to match CI.

CI also starts [the production stack](self-hosting.md) with Docker and rootless Podman. In a disposable checkout and on a disposable engine, run `./scripts/self-host.sh up` followed by `PURUZ_TEST_ORIGIN=http://localhost:8090 node --test scripts/self-host.test.mjs`. This creates test accounts, submits a report and replaces the containers to check attachment access and persistence. Never use a live installation.

## Edit the guides

The files in `docs/` feed both GitHub and Docusaurus. Add a Markdown file there and register its filename without the extension in `apps/docs/sidebars.js`. Use relative Markdown links for other guides. The site configuration and homepage live in `apps/docs/`.

Run `pnpm docs:dev` and open [the local site](http://localhost:3000/puruz/). Use `pnpm docs:build` followed by `pnpm docs:serve` to check the production output. The build fails on broken internal links or anchors.

## Publish the site

The Documentation workflow builds on pull requests and pushes to `main`. It also runs when the repository becomes public. Only public builds from `main` outside pull requests can upload and deploy a site.

For the first publication, select **GitHub Actions** under **Settings → Pages → Build and deployment → Source** once Pages is available. If the visibility change triggered a run before setup, run **Actions → Documentation → Run workflow** on `main`. Subsequent pushes publish to [furkanalptokac.github.io/puruz](https://furkanalptokac.github.io/puruz/).
