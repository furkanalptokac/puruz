# @puruz/react

Embed the self-hosted Pürüz bug report widget in React 18+. This adapter shares a single browser instance with `@puruz/widget`.

## Install

```sh
npm install @puruz/widget @puruz/react
```

```tsx
'use client';

import { PuruzWidget } from '@puruz/react';

export default function Feedback() {
  return <PuruzWidget projectKey="YOUR_PUBLIC_KEY" apiUrl="https://bugs.example.org" />;
}
```

Render `<Feedback />` once in your root component. In the Next.js App Router, keep the client directive in this file and render the component inside the root layout's body. React Strict Mode can remount effects in development. The adapter cleans up its own instance.

## Optional inputs

- `buttonLabel` overrides the project label. Leave it blank to inherit the dashboard setting.
- `reporterEmail` prefills an editable address. Provide it at runtime with the visitor's consent.
- `enabled` defaults to true. Disabling the widget or changing inputs discards the current draft and diagnostic history.

## Connect a project

Create a project in the [Pürüz dashboard](https://furkanalptokac.github.io/puruz/docs/self-hosting/). Add the website's exact origin to the project's allowed sites. Use the public project key and the browser-reachable API origin without `/api/v1`. Never pass an account token.

Submit a test report and refresh the inbox. If the API returns 403, check the site's scheme, host and port. After rotating a key, update every embed.

[Installation guide](https://furkanalptokac.github.io/puruz/docs/widget-integrations/) · [Privacy and diagnostics](https://furkanalptokac.github.io/puruz/docs/report-diagnostics/) · [MIT license](https://github.com/furkanalptokac/puruz/blob/main/LICENSE)
