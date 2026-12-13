import assert from 'node:assert/strict';
import test from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import { formatLine } from './dev-log.mjs';

const time = new Date(2026, 0, 1, 9, 5, 7);

test('aligns services and keeps one clock even on Vite updates', () => {
  assert.equal(formatLine('api', '[puruz] Recompiled', { time }), '09:05:07  API    │ Recompiled');
  assert.equal(formatLine('widget', '9:05:07 AM [vite] hmr update', { time }), '09:05:07  WIDGET │ hmr update');
  assert.equal(formatLine('web', '\x1b[32mReady\x1b[0m', { time }), '09:05:07  WEB    │ Ready');
});

test('hides routine startup output only in compact mode', () => {
  for (const [name, line] of [
    ['api', '[INFO] Scanning for projects...'],
    ['api', 'INFO  PuruzApiApplication · Starting PuruzApiApplication using Java 21'],
    ['web', '  VITE v6.4.6  ready in 91 ms'],
    ['widget', '  ➜  Local:   http://localhost:5174/'],
  ]) {
    assert.equal(formatLine(name, line), '');
    assert.ok(formatLine(name, line, { verbose: true }).endsWith(line));
  }
});

test('highlights severity without losing diagnostics or stack indentation', () => {
  for (const [name, line, code] of [
    ['api', '[WARNING] Check configuration', 33],
    ['api', 'ERROR ImportService · Invalid value', 31],
    ['web', '[vite] Internal server error: Invalid syntax', 31],
  ]) {
    const colored = formatLine(name, line, { time, color: true });
    assert.ok(colored.includes(`\x1b[1;${code}m`));
    assert.equal(stripVTControlCharacters(colored), formatLine(name, line, { time }));
  }
  assert.ok(formatLine('api', '    at Example.run(Example.java:9)').endsWith('│     at Example.run(Example.java:9)'));
  assert.ok(formatLine('api', 'Using generated security password: example', { verbose: true }).endsWith('[redacted]'));
});
