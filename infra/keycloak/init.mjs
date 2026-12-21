import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const config = JSON.parse(await readFile(new URL('./identity.config.json', import.meta.url), 'utf8'));
const { vault } = JSON.parse(await readFile(new URL('../../config.json', import.meta.url), 'utf8'));
const url = process.env.KEYCLOAK_INTERNAL_URL + '/auth';
const origin = new URL(process.env.GALLERY_PUBLIC_ORIGIN).origin;
const root = {
  username: process.env.KEYCLOAK_ROOT_USER,
  password: process.env.KEYCLOAK_ROOT_PASSWORD
};
const users = [
  { username: process.env.GALLERY_ADMIN_USERNAME, password: process.env.GALLERY_ADMIN_PASSWORD, role: 'gallery-admin' },
  { username: process.env.GALLERY_MEMBER_USERNAME, password: process.env.GALLERY_MEMBER_PASSWORD, role: 'gallery-user' }
];

async function accessToken() {
  for (let attempt = 0; attempt < 90; attempt++) {
    const response = await fetch(url + '/realms/master/protocol/openid-connect/token', {
      method: 'POST',
      body: new URLSearchParams({ ...root, client_id: 'admin-cli', grant_type: 'password' }),
      signal: AbortSignal.timeout(5000)
    }).catch(() => null);
    if (response?.ok) return (await response.json()).access_token;
    await delay(2000);
  }
  throw new Error('Keycloak did not accept its bootstrap credentials');
}

const token = await accessToken();
async function admin(path, method = 'GET', data, allowed = []) {
  const response = await fetch(url + '/admin/realms' + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok && !allowed.includes(response.status)) {
    throw new Error(`Keycloak configuration request failed (HTTP ${response.status})`);
  }
  return response;
}

const displayName = 'ArtifactDesk';
const loginTheme = 'artifactdesk';
const path = '/' + config.realm;
const existing = await admin(path, 'GET', undefined, [404]);
if (existing.status === 404) {
  await admin('', 'POST', {
    realm: config.realm,
    enabled: true,
    displayName,
    loginTheme,
    registrationAllowed: false,
    resetPasswordAllowed: false,
    loginWithEmailAllowed: false,
    bruteForceProtected: true,
    failureFactor: 6,
    passwordPolicy: 'length(12)',
    accessTokenLifespan: 300,
    ssoSessionMaxLifespan: vault.sessionLifetimeSeconds,
    internationalizationEnabled: true,
    defaultLocale: 'en',
    supportedLocales: ['en', 'vi'],
    roles: { realm: [{ name: 'gallery-admin' }, { name: 'gallery-user' }] },
    clients: [{
      clientId: config.clientId,
      enabled: true,
      protocol: 'openid-connect',
      publicClient: true,
      standardFlowEnabled: true,
      directAccessGrantsEnabled: false,
      redirectUris: ['/vi/login', '/vi/admin', '/vi/user', '/en/login', '/en/admin', '/en/user', '/silent-sso.html']
        .map((route) => origin + route),
      webOrigins: [origin],
      attributes: { 'pkce.code.challenge.method': 'S256', 'post.logout.redirect.uris': origin + '/##' + origin + '/en/' },
      protocolMappers: [{
        name: 'gallery-api-audience',
        protocol: 'openid-connect',
        protocolMapper: 'oidc-audience-mapper',
        consentRequired: false,
        config: {
          'included.custom.audience': config.audience,
          'access.token.claim': 'true',
          'id.token.claim': 'false'
        }
      }]
    }]
  });
}
for (const { username, password, role } of users) {
  if (!username || !password) continue;
  const lookup = path + '/users?' + new URLSearchParams({ username, exact: 'true' });
  let [user] = await (await admin(lookup)).json();
  if (user) {
    const mappings = await (await admin(`${path}/users/${user.id}/role-mappings/realm`)).json();
    if (!mappings.some((entry) => entry.name === role)) {
      throw new Error('A configured initial account already exists without its expected role.');
    }
    continue;
  }
  await admin(path + '/users', 'POST', {
    username,
    enabled: true,
    firstName: 'Gallery',
    lastName: role === 'gallery-admin' ? 'Admin' : 'Member',
    email: username + '@gallery.invalid',
    emailVerified: true,
    credentials: [{ type: 'password', value: password, temporary: false }]
  });
  [user] = await (await admin(lookup)).json();
  const roleData = await (await admin(path + '/roles/' + role)).json();
  await admin(`${path}/users/${user.id}/role-mappings/realm`, 'POST', [roleData]);
}

const realm = await (await admin(path)).json();
if (!realm.registrationAllowed || realm.displayName !== displayName || realm.loginTheme !== loginTheme) {
  await admin(path, 'PUT', { registrationAllowed: true, displayName, loginTheme });
}
console.log('Keycloak realm, registration and initial roles are ready.');
