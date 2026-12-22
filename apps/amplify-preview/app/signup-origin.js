export function configuredSignupOrigin() {
  const origin = URL.parse(process.env.TURNSTILE_SIGNUP_ORIGIN ?? '');
  if (!origin || origin.href !== origin.origin + '/') return null;

  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
  if (loopback) {
    return !process.env.AMPLIFY_ENVIRONMENT_NAME && ['http:', 'https:'].includes(origin.protocol) ? origin : null;
  }
  return origin.protocol === 'https:' ? origin : null;
}
