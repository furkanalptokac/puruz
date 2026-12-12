import assert from 'node:assert/strict';
import test from 'node:test';
import { messages, reportError, resolveLanguage } from './dist/i18n.js';

test('a project language overrides the visitor language', () => {
  assert.equal(resolveLanguage('en', 'tr-TR'), 'en');
  assert.equal(resolveLanguage('tr', 'en-US'), 'tr');
});

test('automatic mode recognizes Turkish tags and otherwise uses English', () => {
  for (const tag of ['tr', 'tr-TR', 'TR-cy']) {
    assert.equal(resolveLanguage('auto', tag), 'tr');
  }
  for (const tag of ['en', 'de-DE', 'trp', '']) {
    assert.equal(resolveLanguage('auto', tag), 'en');
  }
});

test('missing or unsupported settings preserve the English fallback', () => {
  for (const setting of [null, undefined, 'de', {}, 1]) {
    assert.equal(resolveLanguage(setting, 'tr-TR'), 'en');
  }
});

for (const [locale, text] of Object.entries(messages)) {
  test(`localizes validation errors from current and legacy APIs in ${locale}`, async () => {
    const invalidFields = { title: text.invalidTitle, description: text.invalidDescription, reporterEmail: text.invalidEmail };
    for (const [field, expected] of Object.entries(invalidFields)) {
      for (const source of ['fieldCodes', 'fieldErrors']) {
        const response = Response.json({ [source]: { [field]: 'server message' } }, { status: 400 });
        assert.equal(await reportError(response, text), expected);
      }
    }
  });

  test(`uses local copy for rejected, rate-limited and malformed responses in ${locale}`, async () => {
    for (const [status, expected] of [
      [400, text.failed], [401, text.unavailable], [403, text.unavailable],
      [429, text.rateLimited], [500, text.failed],
    ]) {
      assert.equal(await reportError(new Response('server message', { status }), text), expected);
    }
  });
}
