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
    url: { type: 'string' },
    'title-en': { type: 'string' },
    'description-en': { type: 'string' },
    'category-en': { type: 'string' },
    'file-en': { type: 'string' }
  }
});

if (Boolean(values.file) === Boolean(values.url)) {
  throw new Error('Chọn một trong hai tùy chọn --file hoặc --url.');
}

const {
  file, 'file-en': englishFile, 'title-en': title, 'description-en': description, 'category-en': category, ...entry
} = values;
if ([title, description, category].some((value) => value !== undefined)) {
  entry.en = { title, description, category };
}
if (englishFile && !file) throw new Error('--file-en requires --file.');
const entries = await readCatalog();
validateCatalog([...entries, entry]);

if (file) {
  const html = await readFile(file, 'utf8');
  const translatedHtml = englishFile ? await readFile(englishFile, 'utf8') : null;
  if (translatedHtml !== null && !translatedHtml.trim()) throw new Error('The English HTML file is empty.');
  if (!html.trim()) throw new Error('Tệp HTML trống.');
  await mkdir(new URL('.', artifactFile(entry.slug)), { recursive: true });
  await writeFile(artifactFile(entry.slug), html, { flag: 'wx' });
  if (translatedHtml !== null) {
    await writeFile(new URL('index.en.html', artifactFile(entry.slug)), translatedHtml, { flag: 'wx' });
  }
}

const pendingManifest = new URL(`../.artifacts-${process.pid}.json`, import.meta.url);
await writeFile(pendingManifest, JSON.stringify([entry, ...entries], null, 2) + '\n', { flag: 'wx' });
await rename(pendingManifest, manifest);
console.log(`Đã thêm ${entry.title} tại /a/${entry.slug}/`);
