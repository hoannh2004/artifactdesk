import { allowedOrigin, preflight, readJson, reply, verifyTurnstile } from '../../turnstile.js';

export { preflight as OPTIONS };

// Checks the sign-in form's Turnstile token. The browser then signs in with the backend itself, which
// has no CAPTCHA setting, so this stops bots that use the form, not calls made straight to the backend.
export async function POST(request) {
  const origin = allowedOrigin(request);
  if (!origin) return reply(null, 403, 'ORIGIN_REJECTED');
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return reply(origin, 503, 'SIGNIN_UNAVAILABLE');
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return reply(origin, 415, 'INVALID_SIGNIN');
  }
  const { token } = await readJson(request) ?? {};
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return reply(origin, 403, 'TURNSTILE_REQUIRED');
  }
  try {
    return await verifyTurnstile(secret, token, origin.hostname, 'signin')
      ? reply(origin, 204)
      : reply(origin, 403, 'TURNSTILE_REJECTED');
  } catch {
    return reply(origin, 503, 'SIGNIN_UNAVAILABLE');
  }
}
