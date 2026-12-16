# Install the Pürüz widget

Open a project and choose **Install widget**. Pick your framework to get a snippet with that project's public key and the dashboard's API base URL. Use an API URL reachable from the visitor's browser. Check the project's [allowed origins](widget-language.md#site-access) for each site that will embed it.

Choose **HTML / JS** to use a script tag without a package manager. For a bundled application, install the core and, optionally, one framework adapter. All integrations use the same project settings, report format and privacy controls.

## HTML and JavaScript

Choose **Self-hosted** to serve the widget from the [production stack](self-hosting.md). The script and API share your Pürüz origin. Paste this tag before the closing `</body>` on your website.

```html
<script
  src="https://bugs.example.org/puruz-widget.iife.js"
  data-project-key="YOUR_PUBLIC_KEY"
  data-api-url="https://bugs.example.org"
  defer
></script>
```

Choose **jsDelivr** to load the published browser bundle. Change only the script source to `https://cdn.jsdelivr.net/npm/@puruz/widget@0.1.0/dist/puruz-widget.iife.js`. This makes a third-party request from each visitor's browser. Reports still go to your API. Keep the version pinned and update it deliberately. If you use the development API alone, choose jsDelivr or host the file separately.

To serve a separate copy, install `@puruz/widget` and copy `node_modules/@puruz/widget/dist/puruz-widget.iife.js` to your public assets. The script starts automatically with both data attributes. For manual control, omit them, wait for the script to load, then call `window.Puruz.init({ projectKey, apiUrl })`. Use `window.Puruz.destroy()` to remove it.

## npm and TypeScript

```sh
npm install @puruz/widget
```

```ts
import { mountWidget } from '@puruz/widget';

const dispose = mountWidget({
  projectKey: 'YOUR_PUBLIC_KEY',
  apiUrl: 'https://bugs.example.org',
});

// In your page teardown, call dispose().
```

The [core package](https://www.npmjs.com/package/@puruz/widget) includes TypeScript declarations, styles, the ES module and a standalone browser script. Initialize once in the browser and keep the cleanup function. Use a component instead of this manual call when installing an adapter.

## Frameworks

Run the command for your application at its root. The dashboard offers equivalent commands for pnpm, Yarn and Bun. Keep a single copy of the core and mount the component once, near your app root.

| Framework | Install | Package example |
| --- | --- | --- |
| React or Next.js | `npm install @puruz/widget @puruz/react` | [React](https://www.npmjs.com/package/@puruz/react) |
| Vue or Nuxt | `npm install @puruz/widget @puruz/vue` | [Vue](https://www.npmjs.com/package/@puruz/vue) |
| Angular | `npm install @puruz/widget @puruz/angular` | [Angular](https://www.npmjs.com/package/@puruz/angular) |
| Svelte or SvelteKit | `npm install @puruz/widget @puruz/svelte` | [Svelte](https://www.npmjs.com/package/@puruz/svelte) |

### React and Next.js

```tsx
'use client';

import { PuruzWidget } from '@puruz/react';

export default function FeedbackWidget() {
  return <PuruzWidget projectKey="YOUR_PUBLIC_KEY" apiUrl="https://bugs.example.org" />;
}
```

### Vue and Nuxt

```html
<script setup lang="ts">
import { PuruzWidget } from '@puruz/vue';
</script>

<template>
  <PuruzWidget project-key="YOUR_PUBLIC_KEY" api-url="https://bugs.example.org" />
</template>
```

### Angular

```ts
import { Component } from '@angular/core';
import { PuruzWidget } from '@puruz/angular';

@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [PuruzWidget],
  template: '<puruz-widget projectKey="YOUR_PUBLIC_KEY" apiUrl="https://bugs.example.org" />',
})
export class FeedbackWidget {}
```

### Svelte and SvelteKit

```html
<script lang="ts">
  import { PuruzWidget } from '@puruz/svelte';
</script>

<PuruzWidget projectKey="YOUR_PUBLIC_KEY" apiUrl="https://bugs.example.org" />
```

### Where to mount the component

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

## Work from a checkout

For unpublished changes, install workspace dependencies and run `pnpm build:integrations`. Copy `dist/puruz` into your application's root and install local packages, for example `npm install file:./puruz/widget file:./puruz/vue`. Keep the directory available during builds. To build only the script, run `pnpm build:widget` and use `packages/widget/dist/puruz-widget.iife.js`.

## Troubleshooting

- **Missing launcher** — Verify that the script loaded, both configuration values are set and the component is enabled. Mount only once.
- **No report** — Check the API URL from the visitor's network. A 401 can indicate a rotated project key. A 403 can indicate a mismatch in the allowed site's scheme, host or port.
- **Content security policy** — Allow the script origin in `script-src`, the API origin in `connect-src` and the preview URLs described above. Check browser console errors if inline styles are restricted.

## Verify

Run `pnpm test:integrations` to build and check the local packages, server-side initialization and cleanup. Run `pnpm --filter @puruz/web test` to check snippet generation and `pnpm --filter @puruz/widget test` for widget behavior.

On a test site, verify that one launcher appears and submit a sample report to the project. Check that the report arrives in the dashboard. If you enable [diagnostics](report-diagnostics.md), reload the page to pick up the new settings and verify the visitor's sharing choices.
