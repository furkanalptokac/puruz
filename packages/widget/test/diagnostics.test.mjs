import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanMessage, cleanPageUrl, cleanPath, detectDevice, selectedDiagnostics } from './dist/diagnostics.js';
import { startCapture } from './dist/capture.js';

test('recognizes overlapping browser and operating system signatures', () => {
  for (const [agent, browser, os] of [
    ['Windows NT 10.0 Chrome/121.0 Safari/537.36 Edg/121.2', 'Edge', 'Windows'],
    ['iPhone like Mac OS X Version/17.0 Mobile Safari/605.1', 'Safari', 'iOS'],
    ['Linux Android 12 Chrome/121.0 SamsungBrowser/23', 'Samsung Internet', 'Android'],
    ['Macintosh Firefox/136.0', 'Firefox', 'macOS'],
    ['CrOS Chrome/121.0', 'Chrome', 'ChromeOS'],
    ['Linux Chrome/120.0 OPR/95.0', 'Opera', 'Linux'],
  ]) {
    assert.equal(detectDevice(agent).browser, browser);
    assert.ok(detectDevice(agent).browserVersion);
    assert.equal(detectDevice(agent).os, os);
  }
  assert.equal(detectDevice('Unknown').browser, undefined);
});

test('strips URL credentials, queries, fragments, private routes and opaque identifiers', () => {
  assert.equal(cleanPageUrl('https://name:pass@example.org/users/guest/cart?code=secret#hash'), 'https://example.org/users/_/cart');
  assert.equal(cleanPageUrl('javascript:alert(1)'), undefined);
  assert.equal(cleanPageUrl('not a URL'), undefined);
  assert.equal(cleanPath('/reset/abc/token/private/123456/mail%40example.org?q=q#test'), '/reset/_/_/_/_/_');
  assert.equal(cleanPath('/a/'.repeat(500)).length, 256);
  assert.equal(cleanPath('/orders/48c2d1c9-cafe-478a-8cec-30f190c4a606/view'), '/orders/_/view');
});

test('never serializes arbitrary console data or takes stacks or sensitive assignments', () => {
  for (const value of ['password: 123', 'Bearer abc', 'user@example.org', 'session id', 'x=y',
    'Authorization: Basic abc', '{"foo":"bar"}', { toString() { throw Error(); } }]) {
    assert.equal(cleanMessage(value), '[redacted]');
  }
  assert.equal(cleanMessage(new Error('Failure at https://example.org/app#abc\nsecret details')), '[redacted]');
  assert.equal(cleanMessage('Failure at https://example.org/app#abc\nother data'), 'Failure at [url]');
  assert.equal(cleanMessage('Unexpected error '.repeat(30)).length, 240);
});

test('only includes explicitly selected logs and drops all metadata on opt-out', () => {
  const snapshot = {
    device: { browser: 'Firefox' }, userAgent: 'Firefox/132', pageUrl: 'https://example.org/',
    consoleErrors: [{ message: 'Error' }], networkErrors: [{ path: '/api' }],
  };
  assert.deepEqual(selectedDiagnostics(snapshot, false, true, true), { includeDiagnostics: false });
  assert.deepEqual(selectedDiagnostics(undefined, true), { includeDiagnostics: false });
  assert.deepEqual(selectedDiagnostics(snapshot, true).diagnostics, { device: snapshot.device });
  assert.deepEqual(selectedDiagnostics(snapshot, true, true).diagnostics,
    { device: snapshot.device, consoleErrors: snapshot.consoleErrors });
  assert.deepEqual(selectedDiagnostics(snapshot, true, false, true).diagnostics,
    { device: snapshot.device, networkErrors: snapshot.networkErrors });
});

const api = 'https://api.example.org';
function fixture(t) {
  class Xhr extends EventTarget {
    open(method, url, ...args) { this.opened = [method, url, ...args]; }
    send(body) { this.bodySent = body; }
    finish(type, status = 0) {
      this.status = status;
      this.dispatchEvent(new Event(type));
    }
  }
  const calls = [];
  const error = (...args) => { calls.push(args); };
  const fetch = async (input, options) => {
    calls.push([input, options]);
    if (options?.problem) throw options.problem;
    return { status: options?.status ?? 503 };
  };
  const window = Object.assign(new EventTarget(), {
    fetch, XMLHttpRequest: Xhr, location: { href: 'https://example.org/app?key=abc' },
    innerWidth: 1190, innerHeight: 670, screen: { width: 1920, height: 1080 },
  });
  for (const [key, value] of Object.entries({
    window, document: { baseURI: 'https://example.org/' }, navigator: { userAgent: 'Firefox/132', language: 'tr-TR' },
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const original = console.error;
  console.error = error;
  t.after(() => { console.error = original; });
  function start(settings) {
    const controller = new AbortController();
    t.after(() => controller.abort());
    return { ...startCapture(settings, api, controller.signal), stop: () => controller.abort() };
  }
  return { window, calls, Xhr, error, fetch, start };
}

test('default capture leaves the host untouched and returns limited device data', (t) => {
  const { start, error, fetch, Xhr } = fixture(t);
  const { send, open } = Xhr.prototype;
  const capture = start({});
  assert.equal(console.error, error);
  assert.equal(window.fetch, fetch);
  assert.equal(Xhr.prototype.open, open);
  assert.equal(Xhr.prototype.send, send);
  const snapshot = capture.snapshot();
  assert.equal(snapshot.pageUrl, 'https://example.org/app');
  assert.equal(snapshot.device.language, 'tr-TR');
  assert.equal(snapshot.device.viewportWidth, 1190);
  assert.equal(snapshot.device.screenHeight, 1080);
  assert.deepEqual(snapshot.consoleErrors, []);
  assert.deepEqual(snapshot.networkErrors, []);
});

test('console capture forwards the original call, respects age/count limits and freezes reviewed events', (t) => {
  const { start, error, fetch, calls } = fixture(t);
  const now = t.mock.method(Date, 'now', () => 800000);
  const capture = start({ captureConsoleErrors: true });
  assert.equal(window.fetch, fetch);
  const privateObject = { body: 'private' };
  console.error('Something broke', privateObject);
  assert.deepEqual(calls[0], ['Something broke', privateObject]);
  window.dispatchEvent(Object.assign(new Event('error'), { message: 'uncaught' }));
  window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('rejected') }));
  const snapshot = capture.snapshot();
  assert.deepEqual(snapshot.consoleErrors.map(e => e.kind), ['CONSOLE', 'EXCEPTION', 'REJECTION']);
  assert.ok(!JSON.stringify(snapshot).includes('private'));
  for (let i = 0; i < 12; i++) console.error('error ' + i);
  assert.equal(snapshot.consoleErrors.length, 3);
  assert.equal(capture.snapshot().consoleErrors.length, 10);
  assert.equal(capture.snapshot().consoleErrors[0].message, 'error 2');
  now.mock.mockImplementation(() => 1100000);
  assert.deepEqual(capture.snapshot().consoleErrors, []);
  capture.stop();
  assert.equal(console.error, error);
  window.dispatchEvent(Object.assign(new Event('error'), { message: 'after teardown' }));
  assert.deepEqual(capture.snapshot().consoleErrors, []);
});

test('fetch preserves outcomes and only records failed request summaries without widget traffic', async (t) => {
  const { start, error, calls } = fixture(t);
  const capture = start({ captureNetworkErrors: true });
  assert.equal(console.error, error);
  const options = {
    method: 'post',
    get headers() { throw new Error('must not access headers'); },
    get body() { throw new Error('must not access body'); },
  };
  const response = await window.fetch('/api/checkout?foo=private#private', options);
  assert.equal(calls[0][1], options);
  assert.equal(response.status, 503);
  await window.fetch(new Request('https://host.example.org/users/private', { method: 'DELETE' }));
  await window.fetch('/ok', { status: 204 });
  await window.fetch(api + '/api/v1/ingest?private=abc');
  await window.fetch(api + '/api/v1/widget-settings');
  const problems = [new TypeError('private'), new DOMException('private', 'TimeoutError'), new DOMException('private', 'AbortError')];
  for (const problem of problems) await assert.rejects(window.fetch('/problem', { problem }), err => err === problem);
  const { networkErrors } = capture.snapshot();
  assert.equal(networkErrors.length, 5);
  assert.deepEqual(networkErrors.slice(0, 2).map(e => [e.method, e.path, e.status]),
    [['POST', '/api/checkout', 503], ['DELETE', '/users/_', 503]]);
  assert.deepEqual(networkErrors.slice(2).map(e => e.failure), ['NETWORK', 'TIMEOUT', 'ABORT']);
  assert.ok(networkErrors.every(e => e.timestamp > 0 && e.durationMs >= 0));
  assert.ok(!JSON.stringify(networkErrors).includes('private'));
  capture.clear();
  assert.equal(capture.snapshot().networkErrors.length, 0);
});

test('XHR reuse, repeated initialization and teardown do not duplicate or leak events', async (t) => {
  const { start, fetch, Xhr } = fixture(t);
  const { open, send } = Xhr.prototype;
  for (let i = 0; i < 3; i++) {
    const capture = start({ captureNetworkErrors: true });
    const xhr = new Xhr();
    xhr.open('PATCH', '/update#private', true, 'private', 'private');
    xhr.send('private');
    assert.equal(xhr.bodySent, 'private');
    assert.equal(xhr.opened[2], true);
    xhr.finish('load', 403);
    for (const event of ['error', 'timeout', 'abort', 'load']) {
      xhr.open('GET', '/cart');
      xhr.send();
      xhr.finish(event, 200);
    }
    const { networkErrors } = capture.snapshot();
    assert.equal(networkErrors[0].path, '/update');
    assert.deepEqual(networkErrors.map(e => e.failure ?? e.status), [403, 'NETWORK', 'TIMEOUT', 'ABORT']);
    assert.ok(!JSON.stringify(networkErrors).includes('private'));
    xhr.open('GET', '/pending');
    xhr.send();
    const pending = window.fetch('/pending');
    capture.stop();
    xhr.finish('error');
    await pending;
    assert.deepEqual(capture.snapshot().networkErrors, []);
    assert.equal(Xhr.prototype.open, open);
    assert.equal(Xhr.prototype.send, send);
    assert.equal(window.fetch, fetch);
  }
  const active = start({ captureNetworkErrors: true });
  const laterWrapper = () => {};
  window.fetch = laterWrapper;
  active.stop();
  assert.equal(window.fetch, laterWrapper);
});

test('frozen host methods remain usable when diagnostics cannot wrap them', async (t) => {
  const { start, Xhr, fetch } = fixture(t);
  Object.freeze(Xhr.prototype);
  Object.freeze(window);
  const capture = start({ captureNetworkErrors: true });
  assert.equal(window.fetch, fetch);
  assert.equal((await window.fetch('/test')).status, 503);
  const xhr = new Xhr();
  xhr.open('GET', '/test');
  xhr.send();
  xhr.finish('load', 404);
  assert.deepEqual(capture.snapshot().networkErrors, []);
  capture.stop();
});

test('synchronous failures are recorded without replacing the original exception', (t) => {
  const { start, Xhr } = fixture(t);
  const problem = new Error('private');
  window.fetch = Xhr.prototype.send = () => { throw problem; };
  const capture = start({ captureNetworkErrors: true });
  const xhr = new Xhr();
  xhr.open('POST', '/submit');
  assert.throws(() => xhr.send(), err => err === problem);
  assert.throws(() => window.fetch('/products'), err => err === problem);
  assert.deepEqual(capture.snapshot().networkErrors.map(e => [e.path, e.failure]),
    [['/submit', 'NETWORK'], ['/products', 'NETWORK']]);
});
