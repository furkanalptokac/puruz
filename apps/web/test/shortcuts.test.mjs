import test from 'node:test';
import assert from 'node:assert/strict';
import { adjacentReport, inboxCommand, sendNote } from './dist/features/reports/shortcuts.js';

test('inbox shortcuts leave forms, dialogs and browser commands alone', () => {
  for (const [key, command] of Object.entries({ '/': 'search', j: 'next', k: 'previous', c: 'comment', '?': 'help', Escape: 'back' })) {
    assert.equal(inboxCommand({ key }, false, false), command);
    assert.equal(inboxCommand({ key }, true, false), undefined);
    assert.equal(inboxCommand({ key }, false, true), undefined);
    for (const flag of ['isComposing', 'ctrlKey', 'metaKey', 'altKey', 'defaultPrevented']) {
      assert.equal(inboxCommand({ key, [flag]: true }, false, false), undefined);
    }
  }
  assert.equal(inboxCommand({ key: '?', shiftKey: true }, false, false), 'help');
});

test('navigation starts on the visible first report and stops at page boundaries', () => {
  assert.equal(adjacentReport(['a', 'b'], null, 'next'), 'b');
  assert.equal(adjacentReport(['a', 'b'], 'b', 'previous'), 'a');
  assert.equal(adjacentReport(['a', 'b'], 'b', 'next'), undefined);
  assert.equal(adjacentReport(['a'], 'a', 'previous'), undefined);
  assert.equal(adjacentReport([], null, 'next'), undefined);
});

test('notes require a deliberate shortcut and preserve normal line breaks and IME input', () => {
  const key = 'Enter';
  assert.ok(sendNote({ key, ctrlKey: true }));
  assert.ok(sendNote({ key, metaKey: true }));
  assert.ok(!sendNote({ key }));
  assert.ok(!sendNote({ key, metaKey: true, isComposing: true }));
  assert.ok(!sendNote({ key, ctrlKey: true, shiftKey: true }));
});
