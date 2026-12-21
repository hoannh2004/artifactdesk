import Keycloak from 'keycloak-js';
import config from './identity.generated.json';

let session: Promise<Keycloak> | undefined;

export class PrivateApiError extends Error {
  constructor(readonly status: number) {
    super(`Vault request returned ${status}`);
  }
}

export function connectIdentity(locale: string) {
  if (!session) {
    const keycloak = new Keycloak({
      url: window.location.origin + '/auth',
      realm: config.realm,
      clientId: config.clientId
    });
    const init = keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false,
      silentCheckSsoRedirectUri: window.location.origin + '/silent-sso.html',
      silentCheckSsoFallback: false,
      locale
    });
    // Bước kiểm tra ngầm chạy trong iframe và có thể không bao giờ trả lời, ví dụ khi mở sai tên miền.
    const timeout = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('The identity service did not answer.')), 10_000);
    });
    session = Promise.race([init, timeout]).then(() => keycloak);
  }
  return session;
}

export async function privateApi<T>(keycloak: Keycloak, path: string, body?: unknown,
  method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  await keycloak.updateToken(30);
  const response = await fetch('/api/v1/' + path, {
    method,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${keycloak.token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!response.ok) throw new PrivateApiError(response.status);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
