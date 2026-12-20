import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const dist = new URL('../dist/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('.vite/manifest.json', dist), 'utf8'));
const files = new Set();

function visit(key) {
  const entry = manifest[key];
  if (files.has(entry.file)) return;
  files.add(entry.file);
  // Vite records lazy pages separately under dynamicImports.
  for (const dependency of entry.imports || []) visit(dependency);
}

visit('index.html');
let bytes = 0;
let gzip = 0;
for (const file of files) {
  if (!file.endsWith('.js')) continue;
  const js = await readFile(new URL(file, dist));
  bytes += js.byteLength;
  gzip += gzipSync(js).byteLength;
}
console.log(`Storefront JS: ${bytes} bytes (${gzip} gzip)`);
if (!bytes || bytes >= 500000) throw new Error('Initial JS must be below 500 kB.');
