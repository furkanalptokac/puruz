# Install the Pürüz widget

Open a project and choose **Install widget**. Pick your framework to get a snippet with that project's public key and the dashboard's API base URL. Use an API URL reachable from the visitor's browser. Check the project's [allowed origins](widget-language.md#site-access) for each site that will embed it.

The production stack serves a browser script directly. For local packages use a checkout with workspace dependencies installed using `pnpm install`. See the [package guide](contributing.md#package-the-widget) to test distributable archives.

## HTML and JavaScript

When using [the production stack](self-hosting.md), serve the script directly from your Pürüz origin, for example `https://bugs.example.org/puruz-widget.iife.js`. Set `data-api-url` to the same origin.

To host your own copy, run `pnpm build:widget` in the Pürüz checkout. Copy `packages/widget/dist/puruz-widget.iife.js` to your site's public directory. The generated tag assumes the file is served at `/puruz-widget.iife.js`. Adjust `src` if needed and paste the tag before `</body>`.

```html
<script
  src="/puruz-widget.iife.js"
  data-project-key="YOUR_PUBLIC_KEY"
  data-api-url="https://api.example.org"
  defer
></script>
```

The script starts automatically when both data attributes are present. For manual control, load it without the data attributes, then call `window.Puruz.init({ projectKey, apiUrl })` once the script has loaded. Call `window.Puruz.destroy()` to remove it.

## Frameworks

1. Run `pnpm build:integrations` in the Pürüz checkout. It builds the core first, followed by the four adapters.
2. Copy the generated `dist/puruz` directory into the host app, next to its `package.json`. Keep the copied directory available to the app's build, including CI.
3. Choose npm, pnpm, Yarn or Bun in **Install widget** and run the displayed command from the host app. It installs the shared core and one adapter. For example, a Vue app using npm runs `npm install file:./puruz/widget file:./puruz/vue`.
4. Copy the generated snippet into the suggested file. Mount it once near the root so navigation keeps the same widget.

| Application | Adapter | Where to put the snippet |
| --- | --- | --- |
| React 18+ | `@puruz/react` | Import the default export of `FeedbackWidget.tsx` in `App.tsx` and render `<FeedbackWidget />`. |
| Vue 3.5 | `@puruz/vue` | Import `FeedbackWidget.vue` in `App.vue` and render `<FeedbackWidget />`. |
| Angular 20.3+ | `@puruz/angular` | Import `FeedbackWidget` from `feedback-widget.ts`, add it to your standalone root component's `imports` and render `<app-feedback />`. |
| Svelte 5 | `@puruz/svelte` | Import `FeedbackWidget.svelte` in `App.svelte` and render `<FeedbackWidget />`. |
| Next.js App Router | `@puruz/react` | Save `app/FeedbackWidget.tsx` with its `'use client'` directive. Render it inside `<body>` in `app/layout.tsx`. |
| Nuxt 4 | `@puruz/vue` | Save `app/components/FeedbackWidget.client.vue` and render `<FeedbackWidget />` in `app/app.vue`. |
| SvelteKit with Svelte 5 | `@puruz/svelte` | Merge the import and widget into `src/routes/+layout.svelte`. Keep your existing layout and render `children` once. |

The adapters render no widget content on the server. In the browser they start the same Shadow DOM widget, react to input changes and remove the widget when the component is destroyed. Disabling or replacing an instance clears its unsent form and recent diagnostic history.

## Options

| Component input | HTML attribute | Behavior |
| --- | --- | --- |
| `projectKey` | `data-project-key` | Required project public key. Update the snippet after rotating the key. |
| `apiUrl` | `data-api-url` | Required API base URL, without `/api/v1`. |
| `buttonLabel` | `data-button-label` | Optional label for this installation. Leave it blank to inherit [project settings](widget-language.md#widget-settings-fields). |
| `reporterEmail` | `data-reporter-email` | Optional initial value for the editable email field. Use a runtime value for the current visitor. |
| `enabled` | — | Optional boolean for components. Defaults to `true`. |

## Screenshots

All integrations use the same [screenshot](screenshots.md) and [screen recording](screen-recordings.md) controls. Update the API and widget bundle together to enable uploads. Sites with a restrictive content security policy need to allow local object URLs in `img-src` and `media-src` to display previews.

## Verify

Run `pnpm test:integrations` to build and check the local packages, server-side initialization and cleanup. Run `pnpm --filter @puruz/web test` to check snippet generation and `pnpm --filter @puruz/widget test` for widget behavior.

On a test site, verify that one launcher appears and submit a sample report to the project. Check that the report arrives in the dashboard. If you enable [diagnostics](report-diagnostics.md), reload the page to pick up the new settings and verify the visitor's sharing choices.
