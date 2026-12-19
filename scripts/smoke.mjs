import assert from 'node:assert/strict';
import { readCatalog } from './catalog.mjs';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:4173');
const entries = await readCatalog();

async function fetchPage(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(10000) });
  assert.ok(response.ok, `${path} trả về HTTP ${response.status}`);
  return response;
}

for (const [lang, prefix] of [['vi', ''], ['en', '/en']]) {
  const home = await fetchPage(prefix + '/');
  const gallery = await home.text();
  assert.ok(gallery.includes(`<html lang="${lang}">`));
  assert.match(gallery, /Codex Gallery/);

  for (const entry of entries) {
    const path = `${prefix}/a/${entry.slug}/`;
    const detail = await fetchPage(path);
    const html = await detail.text();
    assert.match(html, /data-copy-link/);
    if (entry.url) {
      assert.match(html, /target="_blank"/);
    } else {
      const previewPath = `${prefix}/previews/${entry.slug}/`;
      assert.ok(html.includes(`src="${previewPath}"`));
      assert.match(html, /sandbox="allow-scripts"/);
      const preview = await fetchPage(previewPath);
      assert.match(preview.headers.get('content-security-policy') ?? '', /sandbox allow-scripts/);
      assert.match(await preview.text(), /<!doctype html>/i);
    }
  }
}

console.log(`Verified ${entries.length} artifacts in both languages.`);
