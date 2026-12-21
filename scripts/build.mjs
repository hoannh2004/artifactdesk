import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { artifactFile, readCatalog } from './catalog.mjs';
import { locales } from './locales.mjs';

const output = new URL('../dist/', import.meta.url);
const repository = process.env.GALLERY_REPOSITORY;
const privatePortal = process.env.GALLERY_PORTAL === '1';
const backendUrl = process.env.AMPLIFY_BACKEND_URL;
const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
const unifiedPortal = !privatePortal && Boolean(backendUrl || publishableKey);
const analyticsToken = unifiedPortal ? (process.env.GALLERY_CLOUDFLARE_WEB_ANALYTICS_TOKEN ?? '').trim() : '';
if (analyticsToken && !/^[a-f\d]{32}$/i.test(analyticsToken)) {
  throw new Error('GALLERY_CLOUDFLARE_WEB_ANALYTICS_TOKEN must be the public site token from the Cloudflare Web Analytics snippet.');
}
const endpoint = unifiedPortal ? URL.parse(backendUrl ?? '') : null;
if (unifiedPortal && (!endpoint || !isPublishableKey(publishableKey) || endpoint.href !== endpoint.origin + '/'
  || (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(endpoint.hostname))))) {
  throw new Error('Set AMPLIFY_BACKEND_URL to an HTTPS origin and AMPLIFY_BACKEND_PUBLISHABLE_KEY to the branch publishable key.');
}
const portalText = unifiedPortal ? (await import('../apps/amplify-preview/app/text.js')).text : null;
const config = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
const { name } = config;
const externalPortal = process.env.GALLERY_PORTAL_ORIGIN ? new URL(process.env.GALLERY_PORTAL_ORIGIN) : null;
if (externalPortal && (externalPortal.protocol !== 'https:' || externalPortal.href !== externalPortal.origin + '/')) {
  throw new Error('GALLERY_PORTAL_ORIGIN must be an HTTPS origin.');
}
const wordmark = (await readFile(new URL('../site/wordmark.svg', import.meta.url), 'utf8')).trim();
const entries = await readCatalog();
const htmlEscape = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => value.replace(/[&<>"']/g, (char) => htmlEscape[char]);
const artifactPath = (entry) => `/a/${entry.slug}/`;
const previewPath = (entry) => `/previews/${entry.slug}/`;

function isPublishableKey(key) {
  if (!key) return false;
  if (key.startsWith('hpk_v1.')) return true;
  const [header, payload, signature, extra] = key.split('.');
  if (!header || !payload || !signature || extra !== undefined) return false;
  try {
    const decoded = JSON.parse(Buffer.from(header, 'base64url'));
    const claims = JSON.parse(Buffer.from(payload, 'base64url'));
    return decoded.kid === 'amplifygen3-apikey-hmac-v1'
      && claims['https://amplifygen3.aws/claims/apikey_type'] === 'publishable';
  } catch {
    return false;
  }
}

const previews = {
  palette: '<div class="swatches"><i></i><i></i><i></i><i></i><i></i></div>',
  focus: '<div class="timer-ring"><span>25:00</span><small>TẬP TRUNG</small></div>',
  expense: '<div class="receipt"><span>MỖI NGƯỜI</span><strong>187.500 <small>₫</small></strong><i></i><i></i></div>'
};

function page(lang, title, description, body, { path = '/', actions = '', portalRoute = '', welcome = false } = {}) {
  const text = locales[lang];
  const home = text.prefix + '/';
  const theme = lang === 'vi' ? ['Giao diện', 'Hệ thống', 'Sáng', 'Tối'] : ['Appearance', 'System', 'Light', 'Dark'];
  const analytics = welcome && analyticsToken;
  const analyticsScript = analytics ? ' https://static.cloudflareinsights.com/beacon.min.js' : '';
  const analyticsConnect = analytics ? ' https://cloudflareinsights.com/cdn-cgi/rum' : '';
  const analyticsData = analytics ? ` data-web-analytics="${analyticsToken}"` : '';
  const switches = Object.entries(locales).map(([code, locale]) =>
    `<a href="${portalRoute ? `/${code}/${portalRoute}/` : locale.prefix + path}" lang="${code}" hreflang="${code}"${lang === code ? ' aria-current="page"' : ''}>${code.toUpperCase()}</a>`
  ).join('');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta name="theme-color" content="#f5faff">
  <title>${escape(title)}</title>
  ${unifiedPortal ? `<meta name="referrer" content="${analytics ? 'strict-origin' : 'no-referrer'}">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'${analyticsScript}; style-src 'self'; img-src 'self'; connect-src ${escape(endpoint.origin)}${analyticsConnect}; base-uri 'none'; form-action 'none'">
  ${portalRoute || welcome ? `<script type="module" src="/portal.js"${analyticsData}></script>` : ''}` : ''}
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <script src="/theme.js"></script>
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/app.js"></script>
</head>
<body>
  <header class="topbar">
    <div class="shell topbar-inner">
      <a class="brand" href="${home}" aria-label="${escape(name)}, ${text.home}"><img class="brand-mark" src="/favicon.svg" width="30" height="30" alt="">${wordmark}</a>
      <div class="topbar-actions">
        <select class="theme-select" data-theme-select aria-label="${theme[0]}">
          <option value="system">${theme[1]}</option>
          <option value="light">${theme[2]}</option>
          <option value="dark">${theme[3]}</option>
        </select>
        <nav class="languages" aria-label="${text.language}">${switches}</nav>
      ${actions}
      </div>
    </div>
  </header>
  ${body}
  <footer class="shell footer">
    <a class="footer-brand" href="${home}">${escape(name)}</a>
    ${repository ? `<a href="${escape(repository)}" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>` : ''}
  </footer>
  <span class="toast" role="status" data-toast data-copied="${text.copied}" data-copy-status="${text.copyStatus}" data-manual-copy="${text.manualCopy}" hidden></span>
</body>
</html>\n`;
}

function card(entry, text) {
  const { title, description, category } = entry;
  const illustration = previews[entry.theme]?.replace('TẬP TRUNG', text.prefix ? 'FOCUS' : 'TẬP TRUNG').replace('MỖI NGƯỜI', text.prefix ? 'PER PERSON' : 'MỖI NGƯỜI');
  const art = illustration ?? '<div class="generic-preview">›_</div>';
  const theme = entry.theme ?? 'generic';
  return `<article class="card" data-card data-category="${escape(category)}" data-search="${escape(`${title} ${description} ${category}`)}">
    <a href="${text.prefix}${artifactPath(entry)}" class="card-link">
      <div class="preview ${theme}" aria-hidden="true">${art}</div>
      <div class="card-body">
        <span class="category">${escape(category)}</span>
        <h3>${escape(title)}</h3>
        <p>${escape(description)}</p>
        <span class="card-arrow" aria-hidden="true">↗</span>
      </div>
    </a>
  </article>`;
}

function localized(entry, lang) {
  return lang === 'en' ? { ...entry, ...entry.en } : entry;
}

function welcomePage(lang) {
  const text = locales[lang];
  const [lead, highlight, intro] = lang === 'vi'
    ? ['Thư viện riêng', 'cho công việc.', 'Lưu và tìm lại liên kết đến tài liệu, slide, báo cáo và artifact.']
    : ['Your personal', 'resource library.', 'Save and find links to documents, slides, reports, and artifacts.'];
  const portal = privatePortal || unifiedPortal ? '' : externalPortal?.origin;
  const loginPath = portal === undefined ? null : escape(`${portal}/${lang}/login${unifiedPortal ? '/' : ''}`);
  const actions = loginPath === null
    ? `<p class="welcome-access">${text.portalUnavailable}</p>`
    : `<div class="welcome-actions">
        <a class="button primary" href="${loginPath}">${text.signIn}<span aria-hidden="true">→</span></a>
        <a class="button" href="${loginPath}?register=1">${text.register}</a>
      </div>`;
  return page(lang, `${name} · ${text.home}`, intro, `
  <main class="shell welcome">
    <section class="hero welcome-hero" aria-labelledby="welcome">
      <div class="hero-copy">
        <h1 id="welcome">${lead} <em>${highlight}</em></h1>
        <p>${intro}</p>
        ${actions}
      </div>
      <div class="welcome-visual" aria-hidden="true">
        <img src="/library-hero.webp" width="880" height="704" alt="" fetchpriority="high">
      </div>
    </section>
  </main>`, { welcome: true });
}

function portalPage(lang, route) {
  const copy = portalText[lang];
  const title = route === 'login' ? copy.signIn : copy.library;
  return page(lang, `${title} · ${name}`, copy.description, `
  <main class="shell portal portal--${route}">
    ${route === 'login' ? `<div class="portal-visual" aria-hidden="true"><img src="/library-hero.webp" width="880" height="704" alt=""></div>` : ''}
    <section class="portal-panel" data-portal="${route}">
      <p class="portal-status" role="status">${copy.checking}</p>
    </section>
  </main>`, { portalRoute: route });
}

function homePage(lang) {
  const text = locales[lang];
  const cards = entries.map((entry) => localized(entry, lang));
  const categories = [...new Set(cards.map((entry) => entry.category))];
  const guidePath = lang === 'en' ? '#add-an-artifact' : '/blob/main/README.vi.md#thêm-artifact';

  return page(lang, `${name} · ${text.title}`, text.description, `
  <main class="shell">
    <section class="hero" aria-labelledby="intro">
      <div class="hero-art" aria-hidden="true"><i></i><i></i><i></i><i></i><div>›_</div></div>
      <div class="hero-copy">
        <h1 id="intro">${lang === 'en' ? 'Artifact <em>Gallery</em>' : 'Thư viện <em>Artifact</em>'}</h1>
        <p>${text.intro}</p>
      </div>
    </section>
    <section class="library" aria-labelledby="library-title">
      <div class="library-heading">
        <div class="library-title"><h2 id="library-title">${text.collection}</h2><span class="count" data-count data-singular="${text.artifact}" data-plural="${text.artifacts}" role="status">${cards.length} ${cards.length === 1 ? text.artifact : text.artifacts}</span></div>
        <div class="search">
          <span class="search-icon" aria-hidden="true"></span>
          <input type="search" data-search-input aria-label="${text.search}" placeholder="${text.search}…">
          <kbd aria-hidden="true">/</kbd>
        </div>
      </div>
      <div class="filters" role="group" aria-label="${text.filters}">
        <button type="button" aria-pressed="true" data-filter="">${text.all}</button>
        ${categories.map((category) => `<button type="button" aria-pressed="false" data-filter="${escape(category)}">${escape(category)}</button>`).join('')}
      </div>
      <div class="grid">${cards.map((entry) => card(entry, text)).join('')}</div>
      <div class="empty" data-empty ${cards.length ? 'hidden' : ''}>
        <p>${cards.length ? text.empty : text.emptyLibrary}</p>
        ${cards.length ? `<button type="button" class="button" data-reset>${text.clear}</button>` : ''}
      </div>
    </section>
  </main>
  <dialog class="dialog" data-add-dialog aria-labelledby="add-title">
    <form method="dialog"><button class="button close" aria-label="${text.close}">×</button></form>
    <h2 id="add-title">${text.add}</h2>
    <p>${text.addDescription}</p>
    <blockquote data-prompt>${text.prompt}</blockquote>
    <div class="dialog-actions">
      <button class="button primary" type="button" data-copy-prompt>${text.copyPrompt}</button>
      ${repository ? `<a class="button" href="${escape(repository + guidePath)}" target="_blank" rel="noopener noreferrer">${text.guide} ↗</a>` : ''}
    </div>
  </dialog>`, { path: '/gallery/', actions: `<a class="button" href="/${lang}/user">${text.account}</a>
        <button type="button" class="button primary" data-open-add><span aria-hidden="true">+</span> ${text.add}</button>` });
}

function detail(entry, lang) {
  const text = locales[lang];
  const url = entry.url ? new URL(entry.url) : null;
  const title = escape(entry.title);
  const previewUrl = text.prefix + previewPath(entry);
  const open = url
    ? `<a class="button primary" href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">${text.open} ↗</a>`
    : `<a class="button" href="${previewUrl}" download="${entry.slug}.html">${text.download}</a>`;
  const preview = url
    ? `<div class="external"><div class="generic-preview" aria-hidden="true">↗</div><h2>${escape(url.hostname)}</h2><p>${text.external}</p>${open}</div>`
    : `<div class="frame-wrap"><iframe src="${previewUrl}" title="${title}" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe></div>`;

  return page(lang, `${entry.title} · ${name}`, entry.description, `
    <main class="shell detail">
      <a class="back" href="${text.prefix}/gallery/">← ${text.collection}</a>
      <div class="detail-heading">
        <div><span class="category">${escape(entry.category)}</span><h1>${title}</h1><p>${escape(entry.description)}</p></div>
        <div class="detail-actions">${url ? '' : open}<button type="button" class="button primary" data-copy-link>${text.copyLink}</button></div>
      </div>
      ${preview}
    </main>`, { path: artifactPath(entry) });
}

async function previewSource(entry, lang) {
  const original = artifactFile(entry.slug);
  if (lang === 'vi') return readFile(original, 'utf8');

  try {
    return await readFile(new URL('index.en.html', original), 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const source = await readFile(original, 'utf8');
    return source.replace('<html lang="vi" data-bilingual>', '<html lang="en" data-bilingual>');
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const asset of ['style.css', 'app.js', 'theme.js', 'library-hero.webp', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) {
  await copyFile(new URL(`../site/${asset}`, import.meta.url), new URL(asset, output));
}
if (unifiedPortal) {
  const { buildPortal } = await import('../apps/amplify-preview/portal/build.mjs');
  await buildPortal(output, endpoint.origin, publishableKey);
}

for (const [lang, text] of Object.entries(locales)) {
  const languageDirectory = new URL(text.prefix ? text.prefix.slice(1) + '/' : '.', output);
  await mkdir(languageDirectory, { recursive: true });
  await writeFile(new URL('index.html', languageDirectory), welcomePage(lang));
  await writeFile(new URL('404.html', languageDirectory), page(lang, `${text.missing} · ${name}`, text.missingDescription,
    `<main class="shell detail"><div class="empty"><h1>${text.missing}</h1><a class="button" href="${text.prefix}/">${text.goHome}</a></div></main>`));

  if (unifiedPortal) {
    for (const route of ['login', 'library']) {
      const directory = new URL(`${lang}/${route}/`, output);
      await mkdir(directory, { recursive: true });
      await writeFile(new URL('index.html', directory), portalPage(lang, route));
    }
  }

  if (!privatePortal) continue;
  const galleryDirectory = new URL('gallery/', languageDirectory);
  await mkdir(galleryDirectory, { recursive: true });
  await writeFile(new URL('index.html', galleryDirectory), homePage(lang));

  for (const entry of entries) {
    const directory = new URL(artifactPath(entry).slice(1), languageDirectory);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), detail(localized(entry, lang), lang));
    if (!entry.url) {
      const preview = new URL(previewPath(entry).slice(1), languageDirectory);
      await mkdir(preview, { recursive: true });
      await writeFile(new URL('index.html', preview), await previewSource(entry, lang));
    }
  }
}
console.log(privatePortal
  ? `Built ${name} with ${entries.length} artifacts in English and Vietnamese.`
  : `Built the ${name} welcome page in English and Vietnamese.`);
