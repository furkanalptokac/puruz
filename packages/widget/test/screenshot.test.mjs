import assert from 'node:assert/strict';
import test from 'node:test';
import { reportBody, requestScreenCapture } from './dist/screenshot.js';

const payload = { title: 'Orders', description: 'Cannot submit order', includeDiagnostics: false };

test('screen capture offers the reporting tab first and does not request audio', async () => {
  const stream = {};
  const devices = {
    async getDisplayMedia(options) {
      assert.equal(this, devices);
      assert.equal(options.selfBrowserSurface, 'include');
      assert.equal(options.preferCurrentTab, true);
      assert.equal(options.video.displaySurface, 'browser');
      assert.equal(options.audio, false);
      return stream;
    },
  };
  assert.equal(await requestScreenCapture(devices), stream);
});

test('canceling capture does not prompt for a different source', async () => {
  let requests = 0;
  const devices = {
    async getDisplayMedia() {
      requests++;
      throw new DOMException('Canceled', 'NotAllowedError');
    },
  };
  await assert.rejects(requestScreenCapture(devices), { name: 'NotAllowedError' });
  assert.equal(requests, 1);
});

test('reports without an image retain the JSON contract', () => {
  assert.equal(reportBody(payload), JSON.stringify(payload));
});

test('one screenshot travels with the report without exposing the original filename', async () => {
  for (const [format, extension] of [['png', 'png'], ['jpeg', 'jpg']]) {
    const image = new File(['pixels'], 'private-filename.' + extension, { type: 'image/' + format });
    const body = reportBody(payload, image);
    assert.deepEqual([...body.keys()], ['report', 'screenshot']);
    assert.equal(body.get('report').type, 'application/json');
    assert.deepEqual(JSON.parse(await body.get('report').text()), payload);
    assert.equal(body.get('screenshot').name, 'screenshot.' + extension);
    assert.equal(body.get('screenshot').type, image.type);
    assert.equal(await body.get('screenshot').text(), 'pixels');
  }
});
