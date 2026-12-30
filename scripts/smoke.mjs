import assert from 'node:assert/strict';
import { readCatalog } from './catalog.mjs';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:4173');
const entries = await readCatalog();

async function fetchPage(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(10000) });
  assert.ok(response.ok, `${path} trả về HTTP ${response.status}`);
  return response;
}

const switchStyles = await fetchPage('/eclipse.css');
assert.match(switchStyles.headers.get('content-type') ?? '', /^text\/css/);

for (const [lang, prefix] of [['vi', ''], ['en', '/en']]) {
  const home = await fetchPage(prefix + '/');
  const gallery = await home.text();
  assert.ok(gallery.includes(`<html lang="${lang}">`));
  assert.match(gallery, /<title>ArtifactDesk · /);
  assert.match(gallery, /id="welcome"/);
  assert.match(gallery, /href="\/eclipse\.css"/);
  assert.match(gallery, /role="switch"/);
  assert.doesNotMatch(gallery, /data-theme-option="system"/);
  assert.doesNotMatch(gallery, /data-open-add|data-card/);
  if (gallery.includes(`href="/${lang}/login/"`)) {
    assert.ok(gallery.includes(`href="/${lang}/login/?register=1"`));
    for (const route of ['login', 'library']) {
      const portal = await fetchPage(`/${lang}/${route}/`);
      assert.match(await portal.text(), new RegExp(`data-portal="${route}"`));
    }
  }

  const privatePaths = [
    '/gallery/',
    ...entries.flatMap((entry) => [
      `/a/${entry.slug}/`,
      ...(entry.url ? [] : [`/previews/${entry.slug}/`])
    ])
  ];
  for (const path of privatePaths) {
    const response = await fetch(new URL(prefix + path, origin), {
      redirect: 'manual', signal: AbortSignal.timeout(10000)
    });
    assert.equal(response.status, 404, `${prefix + path} must be absent from the welcome deployment`);
  }
}

console.log('Verified both welcome pages and the absence of private artifact routes.');
