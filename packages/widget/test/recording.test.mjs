import assert from 'node:assert/strict';
import test from 'node:test';
import { reportBody } from './dist/screenshot.js';
import { messages, reportError } from './dist/i18n.js';
import { requestRecording, recordScreen } from './dist/recording.js';

test('requests video only and includes the current tab', async () => {
  const options = await requestRecording({ getDisplayMedia: async options => options });
  assert.equal(options.audio, false);
  assert.equal(options.selfBrowserSurface, 'include');
  assert.equal(options.preferCurrentTab, true);
  assert.equal(options.video.frameRate.max, 15);
  assert.equal(options.video.width.max, 1920);
  assert.equal(options.video.height.max, 1080);
});

test('sends a single WebM part with the report and no source filename', async () => {
  const payload = { title: 'Example', includeDiagnostics: false };
  const body = reportBody(payload, new File(['video'], 'secret.webm', { type: 'video/webm' }));
  assert.deepEqual([...body.keys()], ['report', 'recording']);
  assert.equal(body.get('recording').type, 'video/webm');
  assert.equal(body.get('recording').name, 'recording.webm');
  assert.deepEqual(JSON.parse(await body.get('report').text()), payload);
});

test('shows recording-specific errors in both languages', async () => {
  for (const text of Object.values(messages)) {
    const bad = Response.json({ code: 'INVALID_RECORDING' }, { status: 400 });
    assert.equal(await reportError(bad, text, 'recording'), text.recordingRejected);
    assert.equal(await reportError(new Response(null, { status: 413 }), text, 'recording'), text.recordingRejected);
  }
});

for (const action of ['stop', 'timeout', 'ended', 'cancel', 'destroy', 'oversize']) {
  test('releases display tracks and timers on ' + action, async t => {
    const controller = new AbortController();
    const stop = Object.assign(new EventTarget(), { focus() {} });
    const cancel = new EventTarget();
    const track = Object.assign(new EventTarget(), { stop() { this.readyState = 'ended'; } });
    const controls = Object.assign(new EventTarget(), {
      querySelector: s => s === '.pp-stop' ? stop : s === '.pp-cancel' ? cancel : {},
    });
    const wrapper = {
      style: { removeProperty() {} },
      classList: { add() {}, remove() {} },
      querySelector: () => controls,
    };
    const timers = new Map();
    let start;
    const ready = new Promise(resolve => { start = resolve; });
    class Recorder {
      state = 'inactive';
      start() { this.state = 'recording'; start(this); }
      stop() {
        this.state = 'inactive';
        queueMicrotask(() => {
          this.ondataavailable({ data: new Blob(['sample']) });
          this.onstop();
        });
      }
    }
    const globals = {
      window: Object.assign(new EventTarget(), {
        setInterval: (fn, ms) => { timers.set(ms, fn); return ms; },
        setTimeout: (fn, ms) => { timers.set(ms, fn); return ms; },
        clearInterval: id => timers.delete(id),
        clearTimeout: id => timers.delete(id),
      }),
      MediaRecorder: Recorder,
      MediaStream: class {},
      navigator: { mediaDevices: { getDisplayMedia: async () => ({
        getVideoTracks: () => [track], getTracks: () => [track],
      }) } },
    };
    for (const [key, value] of Object.entries(globals)) {
      const old = Object.getOwnPropertyDescriptor(globalThis, key);
      t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
      Object.defineProperty(globalThis, key, { value, configurable: true });
    }
    const result = recordScreen(wrapper, controller.signal);
    const recorder = await ready;
    if (action === 'stop') stop.dispatchEvent(new Event('click'));
    if (action === 'timeout') timers.get(30_000)();
    if (action === 'ended') track.dispatchEvent(new Event('ended'));
    if (action === 'cancel') cancel.dispatchEvent(new Event('click'));
    if (action === 'destroy') controller.abort();
    if (action === 'oversize') recorder.ondataavailable({ data: { size: 10 * 1024 * 1024 + 1 } });

    if (action === 'oversize') await assert.rejects(result);
    else if (action === 'cancel' || action === 'destroy') assert.equal(await result, undefined);
    else assert.equal(await (await result).text(), 'sample');
    assert.equal(track.readyState, 'ended');
    assert.equal(timers.size, 0);
  });
}
