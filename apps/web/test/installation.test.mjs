import assert from 'node:assert/strict';
import test from 'node:test';
import { installCommand, installationSnippet, integrations, managers } from './dist/features/projects/installation.js';

const adapters = {
  react: 'react', vue: 'vue', angular: 'angular', svelte: 'svelte',
  next: 'react', nuxt: 'vue', sveltekit: 'svelte',
};
const key = 'pk_test';
const api = 'https://api.example.org';

test('each installation uses the same npm adapter as its import', () => {
  assert.deepEqual(Object.keys(integrations), ['html', ...Object.keys(adapters)]);
  assert.deepEqual(managers, ['npm', 'pnpm', 'yarn', 'bun']);
  for (const manager of managers) {
    assert.equal(installCommand('html', manager), null);
    for (const [method, adapter] of Object.entries(adapters)) {
      const prefix = manager === 'npm' ? 'npm install' : manager + ' add';
      assert.equal(installCommand(method, manager), prefix + ' @puruz/widget @puruz/' + adapter);
      assert.ok(installationSnippet(method, key, api, '').includes("from '@puruz/" + adapter + "'"));
    }
  }
});

test('blank overrides keep the project label on all platforms', () => {
  for (const method of Object.keys(integrations)) {
    const code = installationSnippet(method, key, api, '   ');
    assert.ok(code.includes(key) && code.includes(api));
    assert.doesNotMatch(code, /buttonLabel|data-button-label/);
  }
});

test('HTML pins the CDN bundle and escapes attributes once', () => {
  const code = installationSnippet('html', 'key"att', api + '?a&b', '  "A&B" </script>  ');
  assert.ok(code.includes('src="https://cdn.jsdelivr.net/npm/@puruz/widget@0.1.0/dist/puruz-widget.iife.js"'));
  assert.ok(code.includes('data-project-key="key&quot;att"'));
  assert.ok(code.includes('data-api-url="' + api + '?a&amp;b"'));
  assert.ok(code.includes('data-button-label="&quot;A&amp;B&quot; &lt;/script&gt;"'));
});

test('user input stays inside a quoted value even in single-file components', () => {
  const label = 'Report "x" \\ ` ${x} {{x}} </script><tag> \u2028 ok';
  for (const method of Object.keys(adapters)) {
    const code = installationSnippet(method, key, api, ' ' + label + ' ');
    assert.doesNotMatch(code, /<tag>|\u2028/);
    const literal = code.match(/"Report (?:[^"\\]|\\.)*"/)?.[0];
    assert.equal(JSON.parse(literal), label);
  }
});

test('SSR snippets specify a client boundary or render the root layout children once', () => {
  assert.ok(installationSnippet('next', key, api, '').startsWith("'use client';"));
  assert.ok(integrations.nuxt.file.endsWith('.client.vue'));
  assert.equal(integrations.sveltekit.file, 'src/routes/+layout.svelte');
  assert.equal(installationSnippet('sveltekit', key, api, '').match(/{@render children\(\)}/g)?.length, 1);
  assert.doesNotMatch(installationSnippet('svelte', key, api, ''), /children/);
});

test('the self-hosted script uses the configured API origin and no CDN', () => {
  const code = installationSnippet('html', key, api + '/', '', 'self');
  assert.ok(code.includes('src="https://api.example.org/puruz-widget.iife.js"'));
  assert.doesNotMatch(code, /jsdelivr/);
});
