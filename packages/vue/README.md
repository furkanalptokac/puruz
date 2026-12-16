# @puruz/vue

Embed the self-hosted Pürüz bug report widget in Vue 3.5+. This adapter shares a single browser instance with `@puruz/widget`.

## Install

```sh
npm install @puruz/widget @puruz/vue
```

```vue
<script setup lang="ts">
import { PuruzWidget } from '@puruz/vue';
</script>

<template>
  <PuruzWidget project-key="YOUR_PUBLIC_KEY" api-url="https://bugs.example.org" />
</template>
```

Render this component once in `App.vue`. With Nuxt 4, save it as `app/components/Feedback.client.vue` and render `<Feedback />` in `app/app.vue`. Use `:enabled="showFeedback"` to bind a boolean.

## Optional inputs

- `buttonLabel` overrides the project label. Leave it blank to inherit the dashboard setting.
- `reporterEmail` prefills an editable address. Provide it at runtime with the visitor's consent.
- `enabled` defaults to true. Disabling the widget or changing inputs discards the current draft and diagnostic history.

## Connect a project

Create a project in the [Pürüz dashboard](https://furkanalptokac.github.io/puruz/docs/self-hosting/). Add the website's exact origin to the project's allowed sites. Use the public project key and the browser-reachable API origin without `/api/v1`. Never pass an account token.

Submit a test report and refresh the inbox. If the API returns 403, check the site's scheme, host and port. After rotating a key, update every embed.

[Installation guide](https://furkanalptokac.github.io/puruz/docs/widget-integrations/) · [Privacy and diagnostics](https://furkanalptokac.github.io/puruz/docs/report-diagnostics/) · [MIT license](https://github.com/furkanalptokac/puruz/blob/main/LICENSE)
