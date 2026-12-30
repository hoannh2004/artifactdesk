import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const headersFor = (path) => Object.fromEntries(config.headers.find(({ source }) => source === path)
  .headers.map(({ key, value }) => [key, value]));
const previewHeaders = headersFor('/:locale(en)?/previews/(.*)');
const sandboxHeaders = headersFor('/sandbox/');
const mime = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', ico: 'image/x-icon', png: 'image/png' };
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? '127.0.0.1';
const sessionCheck = process.env.GALLERY_API_ORIGIN
  ? new URL('/api/v1/gallery-session', process.env.GALLERY_API_ORIGIN)
  : null;
const publicFiles = new Set(['/index.html', '/en/index.html', '/404.html', '/en/404.html', '/style.css', '/eclipse.css', '/app.js', '/home.js', '/theme.js',
  '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png', '/flags/vi.svg', '/flags/en.svg',
  ...['latin-400', 'latin-600', 'vietnamese-400', 'vietnamese-600'].map((font) => `/fonts/be-vietnam-pro-${font}.woff2`)]);
if (process.env.GALLERY_PORTAL !== '1' && process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY) {
  publicFiles.add('/portal.js');
  publicFiles.add('/sandbox/index.html');
  for (const locale of ['vi', 'en']) {
    for (const route of ['login', 'library']) publicFiles.add(`/${locale}/${route}/index.html`);
  }
}

createServer(async (req, res) => {
  try {
    const { pathname: path, search } = new URL(req.url, 'http://localhost');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (!/^\/[a-z0-9./-]*$/i.test(path) || path.includes('..')) {
      res.writeHead(404).end();
      return;
    }
    if (path === '/en' || publicFiles.has(path + '/index.html')
      || /^\/(?:en\/)?(?:gallery|(?:a|previews)\/[a-z0-9-]+)$/.test(path)) {
      res.writeHead(308, { Location: path + '/' + search }).end();
      return;
    }
    const redirect = config.redirects.find(({ source }) => source === path);
    if (redirect) {
      res.writeHead(308, { Location: redirect.destination }).end();
      return;
    }
    const file = path.endsWith('/') ? path + 'index.html' : path;
    const protectedFile = !publicFiles.has(file);
    if (protectedFile) {
      res.setHeader('Cache-Control', 'private, no-store');
      if (!sessionCheck) {
        res.writeHead(404).end();
        return;
      }
      const response = await fetch(sessionCheck, {
        headers: { Cookie: req.headers.cookie ?? '' },
        redirect: 'error',
        signal: AbortSignal.timeout(3000)
      }).catch(() => null);
      if ([401, 403].includes(response?.status)) {
        const locale = path.startsWith('/en/') ? 'en' : 'vi';
        res.writeHead(302, { Location: `/${locale}/login?${new URLSearchParams({ next: path })}` }).end();
        return;
      }
      if (response?.status !== 204) {
        res.writeHead(503).end();
        return;
      }
    }
    const body = await readFile(new URL('../dist' + file, import.meta.url));
    const headers = /^\/(?:en\/)?previews\//.test(path) ? previewHeaders : path === '/sandbox/' ? sandboxHeaders : {};
    if (!protectedFile) {
      // Font không đổi nên giữ lâu dài. Tệp khác được hỏi lại, chưa đổi thì trả 304 và không phải tải lại.
      const etag = `"${createHash('sha256').update(body).digest('base64url')}"`;
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', file.startsWith('/fonts/') ? 'public, max-age=31536000, immutable' : 'no-cache');
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304).end();
        return;
      }
    }
    res.writeHead(200, {
      ...headers,
      'Content-Type': mime[file.split('.').at(-1)] ?? 'application/octet-stream'
    }).end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    const status = error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 500;
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
      .end(req.method === 'HEAD' ? undefined : await readFile(new URL('../dist/404.html', import.meta.url)));
  }
}).listen(port, host, () => console.log(`http://${host}:${port}`));
