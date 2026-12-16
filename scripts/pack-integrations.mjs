import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const output = resolve('dist', 'npm');
await mkdir(output, { recursive: true });

// Keep source workspaces and local installs private. Only the checked tarballs are publishable.
for (const name of ['widget', 'react', 'vue', 'angular', 'svelte']) {
  const source = join('dist', 'puruz', name);
  const manifest = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'));
  assert.equal(manifest.private, true);
  assert.equal(manifest.name, '@puruz/' + name);
  assert.equal(manifest.publishConfig.access, 'public');
  assert.equal(manifest.license, 'MIT');
  assert.ok(!manifest.scripts && !manifest.devDependencies);
  assert.doesNotMatch(JSON.stringify(manifest), /workspace:|file:/);
  delete manifest.private;

  const temp = await mkdtemp(join(tmpdir(), 'puruz-pack-'));
  try {
    const files = ['LICENSE', 'README.md', ...manifest.files];
    for (const file of manifest.files) {
      assert.match(file, /^dist\/[\w.-]+\.(?:js|d\.ts|svelte)$/);
    }
    for (const file of files) {
      const content = await readFile(join(source, file), 'utf8');
      assert.doesNotMatch(content, /localhost:|127\.0\.0\.1|\/Users\/|sourceMappingURL=/);
      await cp(join(source, file), join(temp, file));
    }
    for (const entry of [...Object.values(manifest.exports['.']), manifest.exports['./browser']].filter(Boolean)) {
      assert.ok(files.includes(entry.slice(2)), entry);
    }
    await writeFile(join(temp, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
    const [archive] = JSON.parse(execFileSync('npm', [
      'pack', '--json', '--ignore-scripts', '--pack-destination', output,
    ], { cwd: temp, encoding: 'utf8' }));
    assert.deepEqual(archive.files.map(file => file.path).sort(), [...files, 'package.json'].sort());
    console.log(archive.filename, archive.size, 'bytes', archive.integrity);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
