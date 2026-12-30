/* Zero-dependency static bundle builder for Notestory.
   Copies ONLY public frontend files into ./dist/ so private data/
   and server.js are never uploaded to static hosts. */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const STATIC_FILES = [
  'index.html',
  'sw.js',
  'manifest.webmanifest',
  '_headers',
];

const STATIC_DIRS = ['css', 'icons', 'js'];

async function copyRecursive(src, dest) {
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    const entries = await fs.readdir(src);
    for (const entry of entries) {
      await copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
    return;
  }
  await fs.copyFile(src, dest);
}

async function buildStatic() {
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(DIST_DIR, { recursive: true });

  for (const file of STATIC_FILES) {
    const src = path.join(ROOT_DIR, file);
    const dest = path.join(DIST_DIR, file);
    await fs.copyFile(src, dest);
  }

  for (const dir of STATIC_DIRS) {
    const src = path.join(ROOT_DIR, dir);
    const dest = path.join(DIST_DIR, dir);
    await copyRecursive(src, dest);
  }

  // Create .nojekyll so GitHub Pages serves everything cleanly without Jekyll filtering
  await fs.writeFile(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  console.log('Static bundle built successfully at:', DIST_DIR);
}

buildStatic().catch((err) => {
  console.error('Static build failed:', err);
  process.exit(1);
});
