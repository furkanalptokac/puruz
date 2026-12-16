# @puruz/svelte

Embed the self-hosted Pürüz bug report widget in Svelte 5. This adapter shares a single browser instance with `@puruz/widget`.

## Install

```sh
npm install @puruz/widget @puruz/svelte
```

```svelte
<script lang="ts">
  import { PuruzWidget } from '@puruz/svelte';
</script>

<PuruzWidget projectKey="YOUR_PUBLIC_KEY" apiUrl="https://bugs.example.org" />
```

Add the component to `App.svelte`. With SvelteKit, merge the import and widget into `src/routes/+layout.svelte` alongside the existing `{@render children()}`. Keep the children rendered once. Use `enabled={showFeedback}` for conditional display.

## Optional inputs

- `buttonLabel` overrides the project label. Leave it blank to inherit the dashboard setting.
- `reporterEmail` prefills an editable address. Provide it at runtime with the visitor's consent.
- `enabled` defaults to true. Disabling the widget or changing inputs discards the current draft and diagnostic history.

## Connect a project

Create a project in the [Pürüz dashboard](https://furkanalptokac.github.io/puruz/docs/self-hosting/). Add the website's exact origin to the project's allowed sites. Use the public project key and the browser-reachable API origin without `/api/v1`. Never pass an account token.

Submit a test report and refresh the inbox. If the API returns 403, check the site's scheme, host and port. After rotating a key, update every embed.

[Installation guide](https://furkanalptokac.github.io/puruz/docs/widget-integrations/) · [Privacy and diagnostics](https://furkanalptokac.github.io/puruz/docs/report-diagnostics/) · [MIT license](https://github.com/furkanalptokac/puruz/blob/main/LICENSE)
