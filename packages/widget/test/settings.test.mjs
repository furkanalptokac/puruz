import assert from 'node:assert/strict';
import test from 'node:test';
import { accentText, defaults, parseSettings } from './dist/settings.js';

const disabled = { ...defaults, captureConsoleErrors: false, captureNetworkErrors: false };

test('old and unavailable endpoints keep the default appearance', () => {
  assert.deepEqual(parseSettings(null), { ...disabled, language: 'en' });
  assert.deepEqual(parseSettings({ language: 'tr' }), { ...disabled, language: 'tr' });
  assert.deepEqual(parseSettings({ language: 'auto' }), disabled);
});

test('only accepts supported settings and normalizes valid labels and hex colors', () => {
  assert.deepEqual(parseSettings({
    language: 'auto', theme: 'dark', position: 'bottom-left', accentColor: '#F0A1b2',
    buttonLabel: '  Feedback <3  ', iconOnly: true, captureConsoleErrors: true, name: 'ignored',
  }), {
    language: 'auto', theme: 'dark', position: 'bottom-left', accentColor: '#f0a1b2',
    buttonLabel: 'Feedback <3', iconOnly: true, captureConsoleErrors: true, captureNetworkErrors: false,
  });
  assert.deepEqual(parseSettings({
    language: 'unknown', theme: 'system', position: 'top-left', accentColor: 'red',
    buttonLabel: 'a'.repeat(81), iconOnly: 'false', captureConsoleErrors: 'true', captureNetworkErrors: 1,
  }), { ...disabled, language: 'en' });
});

test('selects contrasting text for both very light and dark accents', () => {
  for (const color of ['#ffffff', '#eeee00', '#00ff00', '#777777']) {
    assert.equal(accentText(color), '#000000');
  }
  for (const color of ['#000000', '#0000ff', '#17191d', '#757575']) {
    assert.equal(accentText(color), '#ffffff');
  }
});

test('blank labels and icon-only mode are independent', () => {
  assert.equal(parseSettings({ buttonLabel: '' }).iconOnly, false);
  assert.equal(parseSettings({ buttonLabel: '  ', iconOnly: true }).iconOnly, true);
  assert.equal(parseSettings({ buttonLabel: 'Feedback', iconOnly: true }).buttonLabel, 'Feedback');
});
