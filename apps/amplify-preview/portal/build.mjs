import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

export async function buildPortal(output, endpoint, publishableKey, { turnstileSiteKey, signupUrl, canonicalSignupOrigin }) {
  await build({
    entryPoints: [fileURLToPath(new URL('entry.jsx', import.meta.url))],
    outfile: fileURLToPath(new URL('portal.js', output)),
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    minify: true,
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.AMPLIFY_BACKEND_URL': JSON.stringify(endpoint),
      'process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(publishableKey),
      'process.env.GALLERY_TURNSTILE_SITE_KEY': JSON.stringify(turnstileSiteKey),
      'process.env.GALLERY_SIGNUP_URL': JSON.stringify(signupUrl),
      'process.env.GALLERY_TURNSTILE_SIGNUP_ORIGIN': JSON.stringify(canonicalSignupOrigin)
    }
  });
}
