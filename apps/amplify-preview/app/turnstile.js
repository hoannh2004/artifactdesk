import { configuredSignupOrigin } from './signup-origin.js';

const maxRequestSize = 8192;

/** The one website origin that may call these routes, or null when the request comes from another. */
export function allowedOrigin(request) {
  const origin = configuredSignupOrigin();
  return origin?.origin === request.headers.get('origin') ? origin : null;
}

export function reply(origin, status, code) {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (origin) headers['Access-Control-Allow-Origin'] = origin.origin;
  return status === 204 ? new Response(null, { status, headers }) : Response.json({ code }, { status, headers });
}

export function preflight(request) {
  const origin = allowedOrigin(request);
  if (!origin) return reply(null, 403, 'ORIGIN_REJECTED');
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': origin.origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
      'Cache-Control': 'no-store'
    }
  });
}

export async function verifyTurnstile(secret, token, hostname, action) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Siteverify unavailable');
  const result = await response.json();
  return result.success === true && result.action === action && result.hostname === hostname;
}

export async function readJson(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      size += value.byteLength;
      if (size > maxRequestSize) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
