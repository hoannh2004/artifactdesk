import { readFile } from 'node:fs/promises';

export const manifest = new URL('../artifacts.json', import.meta.url);
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const themes = ['palette', 'focus', 'expense'];

export function artifactFile(slug) {
  if (!slugPattern.test(slug)) throw new Error(`Slug không hợp lệ: ${slug}`);
  return new URL(`../artifacts/${slug}/index.html`, import.meta.url);
}

export function validateCatalog(entries) {
  if (!Array.isArray(entries)) throw new Error('artifacts.json phải chứa một mảng.');
  const slugs = new Set();

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') throw new Error('Artifact phải là một đối tượng.');
    for (const key of ['slug', 'title', 'description', 'category']) {
      if (typeof entry[key] !== 'string' || !entry[key].trim()) {
        throw new Error(`Artifact ${entry.slug ?? ''} thiếu ${key}.`);
      }
    }
    if (!slugPattern.test(entry.slug)) throw new Error(`Slug không hợp lệ: ${entry.slug}`);
    if (slugs.has(entry.slug)) throw new Error(`Slug bị trùng: ${entry.slug}`);
    slugs.add(entry.slug);

    if (entry.en !== undefined) {
      for (const key of ['title', 'description', 'category']) {
        if (typeof entry.en?.[key] !== 'string' || !entry.en[key].trim()) {
          throw new Error(`Missing English ${key} for ${entry.slug}.`);
        }
      }
    }

    if (entry.url !== undefined) {
      const url = URL.parse(entry.url);
      if (typeof entry.url !== 'string' || url?.protocol !== 'https:' || url.username || url.password) {
        throw new Error(`Liên kết của ${entry.slug} phải dùng HTTPS và không chứa thông tin đăng nhập.`);
      }
    }
    if (entry.theme !== undefined && !themes.includes(entry.theme)) {
      throw new Error(`Giao diện thẻ không hợp lệ cho ${entry.slug}.`);
    }
  }
  return entries;
}

export async function readCatalog() {
  return validateCatalog(JSON.parse(await readFile(manifest, 'utf8')));
}
