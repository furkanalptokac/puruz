import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const origin = process.env.PURUZ_TEST_ORIGIN;
async function host(action) {
  const child = spawn('./scripts/self-host.sh', [action], { stdio: 'inherit' });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0, action);
}

// Run only against a disposable stack. This test restarts all three services.
test('self-hosted dashboard, API and private uploads survive container replacement',
  { skip: !origin }, async () => {
    assert.match(origin, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
    const api = origin + '/api/v1';
    const dashboard = await (await fetch(origin)).text();
    assert.match(dashboard, /puruz_theme/);
    const bundle = dashboard.match(/src="(\/assets\/[^"]+\.js)"/)[1];
    assert.doesNotMatch(await (await fetch(origin + bundle)).text(), /localhost:8080|puruz_dev_password/);
    const widget = await fetch(origin + '/puruz-widget.iife.js');
    assert.match(widget.headers.get('content-type'), /javascript/);
    assert.match(await widget.text(), /Puruz/);

    async function post(path, body, headers = {}) {
      const result = await fetch(api + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
        body: JSON.stringify(body),
      });
      assert.ok(result.ok, path + ' returned ' + result.status);
      return result.json();
    }
    const register = () => post('/auth/register', {
      displayName: 'Test owner', email: randomUUID() + '@example.org', password: randomUUID(),
    });
    const { accessToken } = await register();
    const owner = { Authorization: 'Bearer ' + accessToken };
    const project = await post('/projects', { name: 'Checkout', allowedOrigins: 'https://shop.example.org' }, owner);
    const data = new FormData();
    data.set('report', new Blob([JSON.stringify({
      title: 'Payment stuck', description: 'Spinner never stops.', severity: 'HIGH',
    })], { type: 'application/json' }));
    data.set('screenshot', new Blob([readFileSync('apps/web/public/favicon-32.png')], { type: 'image/png' }), 'sample.png');
    const submit = site => fetch(api + '/ingest', {
      method: 'POST', headers: { 'X-Puruz-Key': project.publicKey, Origin: site }, body: data,
    });
    assert.equal((await submit('https://other.example.org')).status, 403);
    const response = await submit('https://shop.example.org');
    assert.equal(response.status, 201);
    const report = await response.json();
    const image = api + '/projects/' + project.id + '/reports/' + report.id + '/screenshot';
    assert.equal((await fetch(image)).status, 401);
    const other = await register();
    assert.equal((await fetch(image, { headers: { Authorization: 'Bearer ' + other.accessToken } })).status, 404);
    async function readImage() {
      const res = await fetch(image, { headers: owner });
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /^image\/png/);
      assert.match(res.headers.get('cache-control'), /no-store/);
      return Buffer.from(await res.arrayBuffer());
    }
    const before = await readImage();
    assert.ok(before.length > 0);
    await host('down');
    await host('up');
    assert.deepEqual(await readImage(), before);
  });
