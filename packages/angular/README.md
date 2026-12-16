# @puruz/angular

Embed the self-hosted Pürüz bug report widget in Angular 20.3+. This adapter shares a single browser instance with `@puruz/widget`.

## Install

```sh
npm install @puruz/widget @puruz/angular
```

```ts
import { Component } from '@angular/core';
import { PuruzWidget } from '@puruz/angular';

@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [PuruzWidget],
  template: '<puruz-widget projectKey="YOUR_PUBLIC_KEY" apiUrl="https://bugs.example.org" />',
})
export class Feedback {}
```

Import `Feedback` in your standalone root component and render `<app-feedback />` next to the router outlet. Keep Angular Core and Common on matching versions. Use `[enabled]="showFeedback"` to bind a boolean. The component uses signal inputs and starts only in the browser.

## Optional inputs

- `buttonLabel` overrides the project label. Leave it blank to inherit the dashboard setting.
- `reporterEmail` prefills an editable address. Provide it at runtime with the visitor's consent.
- `enabled` defaults to true. Disabling the widget or changing inputs discards the current draft and diagnostic history.

## Connect a project

Create a project in the [Pürüz dashboard](https://furkanalptokac.github.io/puruz/docs/self-hosting/). Add the website's exact origin to the project's allowed sites. Use the public project key and the browser-reachable API origin without `/api/v1`. Never pass an account token.

Submit a test report and refresh the inbox. If the API returns 403, check the site's scheme, host and port. After rotating a key, update every embed.

[Installation guide](https://furkanalptokac.github.io/puruz/docs/widget-integrations/) · [Privacy and diagnostics](https://furkanalptokac.github.io/puruz/docs/report-diagnostics/) · [MIT license](https://github.com/furkanalptokac/puruz/blob/main/LICENSE)
