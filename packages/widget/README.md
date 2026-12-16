# @puruz/widget

Collect bug reports with optional screenshots, short silent recordings and visitor-reviewed diagnostics. The framework-free widget runs in a Shadow DOM and connects to your own Pürüz API.

## JavaScript and TypeScript

```sh
npm install @puruz/widget
```

```ts
import { mountWidget } from '@puruz/widget';

const unmount = mountWidget({
  projectKey: 'YOUR_PUBLIC_KEY',
  apiUrl: 'https://bugs.example.org',
});

// Call unmount() when the page or component is disposed.
```

Use `init(config)` and `destroy()` for manual control. `mountWidget(config)` returns a cleanup function scoped to that mount. Only one widget can be active per page. The module can be imported on the server. Initialize it in the browser.

## Plain HTML

The self-hosted stack includes the browser script. You can also copy `node_modules/@puruz/widget/dist/puruz-widget.iife.js` to your own site.

```html
<script
  src="https://bugs.example.org/puruz-widget.iife.js"
  data-project-key="YOUR_PUBLIC_KEY"
  data-api-url="https://bugs.example.org"
  defer
></script>
```

Omit both attributes for manual control through `window.Puruz.init(config)` after the script loads. Supply an optional `buttonLabel` or `reporterEmail` through configuration or the `data-button-label` and `data-reporter-email` attributes. Avoid embedding personal data in cached pages.

## Connect a project

Create a project in the [Pürüz dashboard](https://furkanalptokac.github.io/puruz/docs/self-hosting/). Add the website's exact origin to the project's allowed sites. Use the public project key and the browser-reachable API origin without `/api/v1`. Never pass an account token.

Submit a test report and refresh the inbox. If the API returns 403, check the site's scheme, host and port. After rotating a key, update every embed.

[Installation guide](https://furkanalptokac.github.io/puruz/docs/widget-integrations/) · [Privacy and diagnostics](https://furkanalptokac.github.io/puruz/docs/report-diagnostics/) · [MIT license](https://github.com/furkanalptokac/puruz/blob/main/LICENSE)
