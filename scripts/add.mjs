import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { artifactFile, manifest, readCatalog, validateCatalog } from './catalog.mjs';

const { values } = parseArgs({
  options: {
    slug: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    category: { type: 'string' },
    file: { type: 'string' },
    url: { type: 'string' }
  }
});

if (Boolean(values.file) === Boolean(values.url)) {
  throw new Error('Chọn một trong hai tùy chọn --file hoặc --url.');
}

const { file, ...entry } = values;
const entries = await readCatalog();
validateCatalog([...entries, entry]);

if (file) {
  const html = await readFile(file, 'utf8');
  if (!html.trim()) throw new Error('Tệp HTML trống.');
  await mkdir(new URL('.', artifactFile(entry.slug)), { recursive: true });
  await writeFile(artifactFile(entry.slug), html, { flag: 'wx' });
}

const pendingManifest = new URL(`../.artifacts-${process.pid}.json`, import.meta.url);
await writeFile(pendingManifest, JSON.stringify([entry, ...entries], null, 2) + '\n', { flag: 'wx' });
await rename(pendingManifest, manifest);
console.log(`Đã thêm ${entry.title} tại /a/${entry.slug}/`);
