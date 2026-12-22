import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { artifactFile, readCatalog } from './catalog.mjs';
import { homeBody, homeIntro, homeNav, shapeTiles } from './home.mjs';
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
const turnstileSiteKey = unifiedPortal ? (process.env.GALLERY_TURNSTILE_SITE_KEY ?? '').trim() : '';
if (turnstileSiteKey && (!externalPortal || !/^[\w-]{10,128}$/.test(turnstileSiteKey))) {
  throw new Error('Turnstile sign-up requires a valid GALLERY_TURNSTILE_SITE_KEY and an HTTPS GALLERY_PORTAL_ORIGIN.');
}
const signupUrl = turnstileSiteKey ? new URL('/api/signup', externalPortal).href : '';
const canonicalSignup = turnstileSiteKey ? (process.env.GALLERY_TURNSTILE_SIGNUP_ORIGIN ?? '').trim() : '';
const canonicalSignupOrigin = URL.parse(canonicalSignup);
if (canonicalSignup && (canonicalSignupOrigin?.protocol !== 'https:'
  || canonicalSignupOrigin.href !== canonicalSignupOrigin.origin + '/')) {
  throw new Error('GALLERY_TURNSTILE_SIGNUP_ORIGIN must be the HTTPS origin allowed by the Turnstile widget.');
}
const wordmark = (await readFile(new URL('../site/wordmark.svg', import.meta.url), 'utf8')).trim();
const entries = await readCatalog();
const htmlEscape = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => value.replace(/[&<>"']/g, (char) => htmlEscape[char]);
const artifactPath = (entry) => `/a/${entry.slug}/`;
const previewPath = (entry) => `/previews/${entry.slug}/`;
// Runs one artifact's HTML, sent by the library, under the sandbox policy vercel.json gives /sandbox/.
const sandboxPage = `<!doctype html>
<meta charset="utf-8">
<script>
addEventListener('message', function show(event) {
  if (event.source !== parent || typeof event.data !== 'string') return;
  removeEventListener('message', show);
  document.open();
  document.write(event.data);
  document.close();
});
</script>
`;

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

const themeIcons = {
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  dark: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  system: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>'
};

const fonts = ['latin-400', 'latin-600', 'vietnamese-400', 'vietnamese-600'];

function page(lang, title, description, body, { path = '/', nav = '', actions = '', portalRoute = '', welcome = false } = {}) {
  const text = locales[lang];
  const home = text.prefix + '/';
  const theme = lang === 'vi' ? ['Giao diện', 'Sáng', 'Tối', 'Theo hệ thống'] : ['Appearance', 'Light', 'Dark', 'System'];
  const analytics = welcome && analyticsToken;
  const analyticsScript = analytics ? ' https://static.cloudflareinsights.com/beacon.min.js' : '';
  const analyticsConnect = analytics ? ' https://cloudflareinsights.com/cdn-cgi/rum' : '';
  const analyticsData = analytics ? ` data-web-analytics="${analyticsToken}"` : '';
  const turnstile = portalRoute === 'login' && turnstileSiteKey;
  const turnstileOrigin = turnstile ? ' https://challenges.cloudflare.com' : '';
  const signupOrigin = turnstile ? ' ' + escape(externalPortal.origin) : '';
  // The library previews artifacts in /sandbox/, which keeps them out of this page's origin.
  const frameSources = turnstile ? "; frame-src https://challenges.cloudflare.com" : portalRoute === 'library' ? "; frame-src 'self'" : '';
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
  <meta name="theme-color" content="#f6f6f6">
  <title>${escape(title)}</title>
  ${unifiedPortal ? `<meta name="referrer" content="${analytics ? 'strict-origin' : 'no-referrer'}">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'${analyticsScript}${turnstileOrigin}; style-src 'self'; img-src 'self'; font-src 'self'; connect-src ${escape(endpoint.origin)}${analyticsConnect}${signupOrigin}${turnstileOrigin}${frameSources}; base-uri 'none'; form-action 'none'">
  ${portalRoute || welcome ? `<script type="module" src="/portal.js"${analyticsData}></script>` : ''}` : ''}
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  ${fonts.map((font) => `<link rel="preload" href="/fonts/be-vietnam-pro-${font}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n  ')}
  <script src="/theme.js"></script>
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/app.js"></script>
  ${welcome ? '<script type="module" src="/home.js" blocking="render"></script>' : ''}
</head>
<body>
  <header class="topbar">
    <div class="shell topbar-inner">
      <a class="brand" href="${home}" aria-label="${escape(name)}, ${text.home}"><img class="brand-mark" src="/favicon.svg" width="30" height="30" alt="">${wordmark}</a>
      ${nav}
      <div class="topbar-actions">
        <div class="theme-switch" role="group" aria-label="${theme[0]}">
          ${Object.entries(themeIcons).map(([value, icon], index) =>
            `<button type="button" data-theme-option="${value}" aria-pressed="false" aria-label="${theme[index + 1]}" title="${theme[index + 1]}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></button>`).join('')}
        </div>
        <nav class="languages" aria-label="${text.language}">${switches}</nav>
      ${actions}
      </div>
    </div>
  </header>
  ${body}
  <footer class="shell footer">
    <p><a class="footer-brand" href="${home}">${escape(name)}</a> <small>${text.copyright}</small></p>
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
  const portal = privatePortal || unifiedPortal ? '' : externalPortal?.origin;
  const loginPath = portal === undefined ? null : escape(`${portal}/${lang}/login${unifiedPortal ? '/' : ''}`);
  const signupPath = loginPath === null ? null : `${loginPath}?register=1`;
  const actions = loginPath === null
    ? `<p class="welcome-access">${text.portalUnavailable}</p>`
    : `<div class="welcome-actions">
        <a class="button primary" href="${loginPath}">${text.signIn}<span aria-hidden="true">→</span></a>
        <a class="button" href="${signupPath}">${text.register}</a>
      </div>`;
  return page(lang, `${name} · ${text.home}`, homeIntro(lang), homeBody(lang, actions, loginPath === null ? '' : actions, loginPath), {
    welcome: true,
    nav: homeNav(lang),
    actions: loginPath === null ? '' : `<div class="topbar-auth">
          <a class="button primary" href="${loginPath}">${text.signIn}</a>
          <a class="button topbar-register" href="${signupPath}">${text.register}</a>
        </div>`
  });
}

function portalPage(lang, route) {
  const copy = portalText[lang];
  const title = route === 'login' ? copy.signIn : copy.library;
  const loading = `<p class="portal-status" role="status">${copy.checking}</p>`;
  return page(lang, `${title} · ${name}`, copy.description, route === 'login' ? `
  <main class="shell auth" data-portal="login">${loading}</main>` : `
  <main class="shell portal portal--library">
    <section class="portal-panel" data-portal="library">${loading}</section>
  </main>`, { portalRoute: route });
}

function homePage(lang) {
  const text = locales[lang];
  const cards = entries.map((entry) => localized(entry, lang));
  const categories = [...new Set(cards.map((entry) => entry.category))];

  return page(lang, `${name} · ${text.title}`, text.description, `
  <main class="shell">
    <section class="hero" aria-labelledby="intro">
      <div class="hero-art" aria-hidden="true">${shapeTiles()}</div>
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
  </main>`, { path: '/gallery/', actions: `<a class="button" href="/${lang}/user">${text.account}</a>
        <a class="button primary" href="/${lang}/user?create=1" data-open-add><span aria-hidden="true">+</span> ${text.add}</a>` });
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
for (const asset of ['style.css', 'app.js', 'home.js', 'theme.js', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) {
  await copyFile(new URL(`../site/${asset}`, import.meta.url), new URL(asset, output));
}
for (const folder of ['fonts/', 'flags/']) await cp(new URL('../site/' + folder, import.meta.url), new URL(folder, output), { recursive: true });
if (unifiedPortal) {
  await mkdir(new URL('sandbox/', output), { recursive: true });
  await writeFile(new URL('sandbox/index.html', output), sandboxPage);
  const { buildPortal } = await import('../apps/amplify-preview/portal/build.mjs');
  await buildPortal(output, endpoint.origin, publishableKey, {
    turnstileSiteKey, signupUrl, canonicalSignupOrigin: canonicalSignupOrigin?.origin ?? ''
  });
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
