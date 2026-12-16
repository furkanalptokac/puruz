import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Local file installs only need the compiled files and runtime dependencies.
for (const adapter of ['widget', 'react', 'vue', 'angular', 'svelte']) {
  const source = join('packages', adapter);
  const target = join('dist', 'puruz', adapter);
  const manifest = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'));
  delete manifest.scripts;
  delete manifest.devDependencies;
  await mkdir(target, { recursive: true });
  await cp(join(source, 'dist'), join(target, 'dist'), { recursive: true });
  await cp(join(source, 'README.md'), join(target, 'README.md'));
  await cp('LICENSE', join(target, 'LICENSE'));
  await writeFile(join(target, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
}
console.log('Copy dist/puruz into the application root for local installation.');
