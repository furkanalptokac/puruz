import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { destroy, init, mountWidget } from '../dist/puruz/widget/dist/puruz-widget.es.js';

const config = { projectKey: 'pk_example', apiUrl: 'https://api.example.org/' };

test('local packages contain their entry points and use the host application’s shared widget', async () => {
  for (const name of ['widget', 'react', 'vue', 'angular', 'svelte']) {
    const root = new URL('../dist/puruz/' + name + '/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
    assert.equal(manifest.name, '@puruz/' + name);
    assert.equal(manifest.private, true);
    assert.equal(manifest.types, manifest.exports['.'].types);
    assert.doesNotMatch(JSON.stringify(manifest), /workspace:/);
    if (name !== 'widget') assert.ok(manifest.peerDependencies['@puruz/widget']);
    for (const file of Object.values(manifest.exports['.'])) {
      await access(new URL(file, root));
    }
  }
});

test('the widget can be imported and initialized during server rendering', () => {
  assert.equal(typeof document, 'undefined');
  init(config);
  mountWidget(config)();
  destroy();
});

test('stale, disabled or incomplete mounts leave the current widget running', async (t) => {
  const requests = [];
  globalThis.window = { setTimeout, clearTimeout };
  globalThis.document = { getElementById: () => null };
  t.mock.method(globalThis, 'fetch', (url, { signal }) => {
    requests.push({ url, signal });
    return new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
  });
  t.after(() => {
    destroy();
    delete globalThis.document;
    delete globalThis.window;
  });

  const previous = mountWidget(config);
  const current = mountWidget({ ...config, projectKey: 'pk_replacement' });
  assert.equal(requests[0].url, 'https://api.example.org/api/v1/widget-settings');
  assert.equal(requests[0].signal.aborted, true);
  previous();
  init();
  mountWidget({ ...config, enabled: false })();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].signal.aborted, false);
  current();
  current();
  assert.equal(requests[1].signal.aborted, true);
  // Let the canceled settings requests finish before releasing the browser stubs.
  await new Promise((resolve) => setImmediate(resolve));
});
