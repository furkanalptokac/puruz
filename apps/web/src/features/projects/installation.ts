export const integrations = {
  html: { name: 'HTML / JS', file: 'index.html', adapter: null },
  react: { name: 'React', file: 'FeedbackWidget.tsx', adapter: 'react' },
  vue: { name: 'Vue', file: 'FeedbackWidget.vue', adapter: 'vue' },
  angular: { name: 'Angular', file: 'feedback-widget.ts', adapter: 'angular' },
  svelte: { name: 'Svelte', file: 'FeedbackWidget.svelte', adapter: 'svelte' },
  next: { name: 'Next.js', file: 'app/FeedbackWidget.tsx', adapter: 'react' },
  nuxt: { name: 'Nuxt', file: 'app/components/FeedbackWidget.client.vue', adapter: 'vue' },
  sveltekit: { name: 'SvelteKit', file: 'src/routes/+layout.svelte', adapter: 'svelte' },
} as const;

export type Integration = keyof typeof integrations;
export const managers = ['npm', 'pnpm', 'yarn', 'bun'] as const;
export type PackageManager = typeof managers[number];

export type ScriptSource = 'cdn' | 'self';
const widgetCdn = 'https://cdn.jsdelivr.net/npm/@puruz/widget@0.1.0/dist/puruz-widget.iife.js';

export function installCommand(method: Integration, manager: PackageManager) {
  const { adapter } = integrations[method];
  if (!adapter) return null;
  const command = manager === 'npm' ? 'npm install' : manager + ' add';
  return `${command} @puruz/widget @puruz/${adapter}`;
}

function attribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

// Keep literal closing tags out of single-file component scripts.
function literal(value: string) {
  return JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')
    .replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029');
}

export function installationSnippet(method: Integration, projectKey: string, apiUrl: string, label: string, source: ScriptSource = 'cdn') {
  const buttonLabel = label.trim();
  const options = { projectKey, apiUrl, ...(buttonLabel ? { buttonLabel } : {}) };
  const entries = Object.entries(options);
  switch (method) {
    case 'html':
      return `<script
  src="${source === 'cdn' ? widgetCdn : attribute(apiUrl.replace(/\/+$/, '') + '/puruz-widget.iife.js')}"
  data-project-key="${attribute(projectKey)}"
  data-api-url="${attribute(apiUrl)}"${buttonLabel ? '\n  data-button-label="' + attribute(buttonLabel) + '"' : ''}
  defer
></script>`;

    case 'react':
    case 'next':
      return `${method === 'next' ? "'use client';\n\n" : ''}import { PuruzWidget } from '@puruz/react';

export default function FeedbackWidget() {
  return (
    <PuruzWidget
${entries.map(([key, value]) => `      ${key}={${literal(value)}}`).join('\n')}
    />
  );
}`;

    case 'vue':
    case 'nuxt':
      return `<script setup lang="ts">
import { PuruzWidget } from '@puruz/vue';

const options = {
${entries.map(([key, value]) => `  ${key}: ${literal(value)},`).join('\n')}
};
</script>

<template>
  <PuruzWidget v-bind="options" />
</template>`;

    case 'angular':
      return `import { Component } from '@angular/core';
import { PuruzWidget } from '@puruz/angular';

@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [PuruzWidget],
  template: \`
    <puruz-widget
${entries.map(([key]) => `      [${key}]="${key}"`).join('\n')}
    />
  \`,
})
export class FeedbackWidget {
${entries.map(([key, value]) => `  readonly ${key} = ${literal(value)};`).join('\n')}
}`;

    case 'svelte':
    case 'sveltekit': {
      const layout = method === 'sveltekit';
      return `<script lang="ts">
  import { PuruzWidget } from '@puruz/svelte';${layout ? `
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();` : ''}
</script>

${layout ? '{@render children()}\n' : ''}<PuruzWidget
${entries.map(([key, value]) => `  ${key}={${literal(value)}}`).join('\n')}
/>`;
    }
  }
}
