import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const build = new URL('../build/', import.meta.url);
const docs = new URL('../../../docs/', import.meta.url);
const site = 'https://furkanalptokac.github.io/puruz/';

test('every Markdown guide is included in the project site and sitemap', async () => {
  const sitemap = await readFile(new URL('sitemap.xml', build), 'utf8');
  const guides = (await readdir(docs)).filter(file => file.endsWith('.md'));
  assert.ok(guides.includes('quickstart.md'));
  for (const file of guides) {
    const path = 'docs/' + file.slice(0, -3) + '/';
    const html = await readFile(new URL(path + 'index.html', build), 'utf8');
    assert.ok(html.includes(site + path), file);
    assert.ok(sitemap.includes('<loc>' + site + path + '</loc>'), file);
  }
});

test('the homepage keeps local navigation and assets under /puruz/', async () => {
  const html = await readFile(new URL('index.html', build), 'utf8');
  assert.ok(html.includes('/puruz/docs/self-hosting/'));
  for (const [, url] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
    assert.ok(url.startsWith('/puruz/'), url);
  }
});
