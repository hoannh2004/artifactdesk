import { createServerAdmin } from '@aws-amplifygen3/auth-js/server';
import { createClient } from '@aws-amplifygen3/backend-client-js';

const maxRequestSize = 8192;
const action = 'signup';
const locales = new Set(['vi', 'en']);

function signupOrigin(request) {
  const origin = URL.parse(process.env.TURNSTILE_SIGNUP_ORIGIN ?? '');
  return origin && origin.href === origin.origin + '/' && origin.origin === request.headers.get('origin')
    && (origin.protocol === 'https:'
      || (origin.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(origin.hostname)))
    ? origin : null;
}

function reply(origin, status, code) {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (origin) headers['Access-Control-Allow-Origin'] = origin.origin;
  return status === 204 ? new Response(null, { status, headers }) : Response.json({ code }, { status, headers });
}

export function OPTIONS(request) {
  const origin = signupOrigin(request);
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

async function verifyTurnstile(secret, token, hostname) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Siteverify unavailable');
  const result = await response.json();
  return result.success === true && result.action === action && result.hostname === hostname;
}

async function readSignup(request) {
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

export async function POST(request) {
  const origin = signupOrigin(request);
  if (!origin) return reply(null, 403, 'ORIGIN_REJECTED');
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  const secret = process.env.TURNSTILE_SECRET;
  if (!backendUrl || !key || !secret) return reply(origin, 503, 'SIGNUP_UNAVAILABLE');
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return reply(origin, 415, 'INVALID_SIGNUP');
  }

  const { token, email, password, name, locale } = await readSignup(request) ?? {};
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return reply(origin, 403, 'TURNSTILE_REQUIRED');
  }
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof password !== 'string' || password.length < 8 || password.length > 128
    || typeof name !== 'string' || !name.trim() || name.length > 100 || !locales.has(locale)) {
    return reply(origin, 400, 'INVALID_SIGNUP');
  }

  try {
    if (!await verifyTurnstile(secret, token, origin.hostname)) {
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
