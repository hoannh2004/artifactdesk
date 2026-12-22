import { createServerAdmin } from '@aws-amplifygen3/auth-js/server';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { allowedOrigin, preflight, readJson, reply, verifyTurnstile } from '../../turnstile.js';

const locales = new Set(['vi', 'en']);

export { preflight as OPTIONS };

export async function POST(request) {
  const origin = allowedOrigin(request);
  if (!origin) return reply(null, 403, 'ORIGIN_REJECTED');
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  const secret = process.env.TURNSTILE_SECRET;
  if (!backendUrl || !key || !secret) return reply(origin, 503, 'SIGNUP_UNAVAILABLE');
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return reply(origin, 415, 'INVALID_SIGNUP');
  }

  const { token, email, password, name, locale } = await readJson(request) ?? {};
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return reply(origin, 403, 'TURNSTILE_REQUIRED');
  }
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof password !== 'string' || password.length < 8 || password.length > 128
    || typeof name !== 'string' || !name.trim() || name.length > 100 || !locales.has(locale)) {
    return reply(origin, 400, 'INVALID_SIGNUP');
  }

  try {
    if (!await verifyTurnstile(secret, token, origin.hostname, 'signup')) {
      return reply(origin, 403, 'TURNSTILE_REJECTED');
    }

    const admin = createServerAdmin({ baseUrl: new URL('/auth', backendUrl).href });
    const { error } = await admin.createUser({ email, password, name: name.trim() });
    // Keep the response generic for existing addresses and let AWS limit verification resends.
    if (error && !['USER_ALREADY_EXISTS', 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL'].includes(error.code)) {
      return reply(origin, 503, 'SIGNUP_UNAVAILABLE');
    }
    const backend = createClient(backendUrl, key);
    const callbackURL = new URL(`/${locale}/login/?verified=1`, origin).href;
    const delivery = await backend.auth.resendVerificationEmail({ email, callbackURL });
    if (delivery.error && delivery.error.status !== 429
      && !['EMAIL_ALREADY_VERIFIED', 'USER_NOT_FOUND'].includes(delivery.error.code)) {
      return reply(origin, 503, 'SIGNUP_UNAVAILABLE');
    }
    return reply(origin, 200, 'CHECK_EMAIL');
  } catch {
    return reply(origin, 503, 'SIGNUP_UNAVAILABLE');
  }
}
