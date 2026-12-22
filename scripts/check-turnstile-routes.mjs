// Checks that the Amplify app can serve the website's sign-in and registration forms.
// Usage: node scripts/check-turnstile-routes.mjs <amplify-hosting-origin> <website-origin>
const [host, origin] = process.argv.slice(2);
if (!host || !origin) throw new Error('Pass the Amplify hosting origin and the website origin.');

async function check(route) {
  const response = await fetch(new URL(route, host), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: '{}',
    signal: AbortSignal.timeout(10000)
  });
  const { code } = await response.json().catch(() => ({}));
  // Only a route with the right origin and a stored secret gets as far as asking for the token.
  if (response.status !== 403 || code !== 'TURNSTILE_REQUIRED') {
    throw new Error(`${route} answered ${response.status} ${code ?? ''}`.trim());
  }
}

for (let attempt = 1; ; attempt += 1) {
  try {
    await Promise.all(['/api/signin', '/api/signup'].map(check));
    console.log(`Verified sign-in and registration routes for ${origin}.`);
    break;
  } catch (error) {
    // A new deployment takes a few seconds to reach every edge location.
    if (attempt === 10) throw error;
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}
