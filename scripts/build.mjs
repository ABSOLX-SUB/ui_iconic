import './build-auth.mjs';
import './build-components.mjs';
import { mkdir, copyFile, cp, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SITE_FILES } from '../server/site-files.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');

// Main Web becomes the root of the published site.
await mkdir(dist, { recursive: true });
for (const file of SITE_FILES['Main Web']) await copyFile(path.join(root, 'Main Web', file), path.join(dist, file));
await cp(path.join(root, 'Main Web', 'assets'), path.join(dist, 'assets'), { recursive: true });

// The dashboards sit beside it, so their links to Main Web point one level up.
for (const folder of ['Super Admin', 'Client Dashboard']) {
  await mkdir(path.join(dist, folder), { recursive: true });
  for (const file of SITE_FILES[folder]) {
    const text = await readFile(path.join(root, folder, file), 'utf8');
    await writeFile(path.join(dist, folder, file), text.replace(/\.\.\/Main(?: |%20)Web\//g, '../'));
  }
}
console.log('Built static website in dist/');
