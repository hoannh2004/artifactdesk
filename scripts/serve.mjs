import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const previewHeaders = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]));
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? '127.0.0.1';

createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (!/^\/[a-z0-9./-]*$/i.test(path) || path.includes('..')) {
      res.writeHead(404).end();
      return;
    }
    if (path === '/en' || /^\/(?:en\/)?(a|previews)\/[a-z0-9-]+$/.test(path)) {
      res.writeHead(308, { Location: path + '/' }).end();
      return;
    }
    const redirect = config.redirects.find(({ source }) => source === path);
    if (redirect) {
      res.writeHead(308, { Location: redirect.destination }).end();
      return;
    }
    const file = path.endsWith('/') ? path + 'index.html' : path;
    const body = await readFile(new URL('../dist' + file, import.meta.url));
    const headers = /^\/(?:en\/)?previews\//.test(path) ? previewHeaders : {};
    res.writeHead(200, {
      ...headers,
      'Content-Type': (mime[file.split('.').at(-1)] ?? 'application/octet-stream') + '; charset=utf-8'
    }).end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    const status = error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 500;
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
      .end(req.method === 'HEAD' ? undefined : await readFile(new URL('../dist/404.html', import.meta.url)));
  }
}).listen(port, host, () => console.log(`http://${host}:${port}`));
