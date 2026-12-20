import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { readFile } from 'node:fs/promises';

const base = new URL(process.argv[2] ?? 'http://localhost:8080');
const { realm } = JSON.parse(await readFile(new URL('../infra/keycloak/identity.config.json', import.meta.url), 'utf8'));

async function fetchPath(path, options = {}) {
  return fetch(new URL(path, base), { signal: AbortSignal.timeout(4000), ...options });
}

let anonymous;
for (let attempt = 0; attempt < 30; attempt += 1) {
  anonymous = await fetchPath('/api/v1/artifacts').catch(() => null);
  if (anonymous?.status === 401) break;
  await delay(1000);
}
assert.equal(anonymous?.status, 401, 'NestJS should reject anonymous artifact requests');
assert.equal(anonymous.headers.get('cache-control'), 'no-store');

for (const [lang, portal] of [['vi', 'admin'], ['en', 'user']]) {
  const prefix = lang === 'vi' ? '' : '/en';
  const welcome = await fetchPath(prefix + '/');
  assert.equal(welcome.status, 200);
  const intro = await welcome.text();
  assert.ok(intro.includes(`href="/${lang}/login"`));
  assert.ok(intro.includes(`href="/${lang}/login?register=1"`));

  for (const path of ['/gallery/', '/gallery/index.html', '/a/focus-timer/', '/previews/focus-timer/']) {
    const restricted = await fetchPath(prefix + path, { redirect: 'manual' });
    assert.equal(restricted.status, 302);
    const login = new URL(restricted.headers.get('location'), base);
    assert.equal(login.pathname, `/${lang}/login`);
    assert.equal(login.searchParams.get('next'), prefix + path);
    assert.match(restricted.headers.get('cache-control') ?? '', /no-store/);
  }

  const page = await fetchPath(`/${lang}/${portal}`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), new RegExp(`<html lang="${lang}"`));
}

const issuer = base.origin + '/auth/realms/' + realm;
const discovery = await fetch(issuer + '/.well-known/openid-configuration', { signal: AbortSignal.timeout(4000) });
assert.equal(discovery.status, 200);
const config = await discovery.json();
assert.equal(config.issuer, issuer);
assert.ok(config.code_challenge_methods_supported.includes('S256'));
console.log('Verified both welcome pages, the Keycloak issuer and blocked anonymous gallery and API access.');
