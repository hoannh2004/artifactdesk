import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { artifactFile, readCatalog } from './catalog.mjs';

const output = new URL('../dist/', import.meta.url);
const repository = 'https://github.com/hoannh2004/codex-artifact-gallery';
const entries = await readCatalog();
const htmlEscape = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => value.replace(/[&<>"']/g, (char) => htmlEscape[char]);
const artifactPath = (entry) => `/a/${entry.slug}/`;
const previewPath = (entry) => `/previews/${entry.slug}/`;

const previews = {
  palette: '<div class="swatches"><i></i><i></i><i></i><i></i><i></i></div>',
  focus: '<div class="timer-ring"><span>25:00</span><small>TẬP TRUNG</small></div>',
  expense: '<div class="receipt"><span>MỖI NGƯỜI</span><strong>187.500 <small>₫</small></strong><i></i><i></i></div>'
};

function page(title, description, body, actions = '') {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta name="theme-color" content="#101117">
  <title>${escape(title)}</title>
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/app.js"></script>
</head>
<body>
  <header class="topbar">
    <div class="shell topbar-inner">
      <a class="brand" href="/" aria-label="Codex Gallery, trang chủ"><span class="brand-mark" aria-hidden="true">›<i></i></span>Codex Gallery</a>
      ${actions}
    </div>
  </header>
  ${body}
  <footer class="shell footer">
    <a class="footer-brand" href="/">Codex Gallery</a>
    <a href="${repository}" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
  </footer>
  <span class="toast" role="status" data-toast hidden></span>
</body>
</html>\n`;
}

function card(entry) {
  const { title, description, category } = entry;
  const art = previews[entry.theme] ?? '<div class="generic-preview">›_</div>';
  const theme = entry.theme ?? 'generic';
  return `<article class="card" data-card data-category="${escape(category)}" data-search="${escape(`${title} ${description} ${category}`)}">
    <a href="${artifactPath(entry)}" class="card-link">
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

const categories = [...new Set(entries.map((entry) => entry.category))];
const description = 'Thư viện các công cụ, bản mẫu và thử nghiệm tương tác do Codex tạo.';
const home = page('Codex Gallery · Thư viện artifact', description, `
  <main class="shell">
    <section class="hero" aria-labelledby="intro">
      <div class="hero-art" aria-hidden="true"><i></i><i></i><i></i><i></i><div>›_</div></div>
      <div class="hero-copy">
        <h1 id="intro">Thư viện <em>Artifact</em></h1>
        <p>Khám phá, dùng thử và chia sẻ các sản phẩm tương tác do Codex tạo.</p>
      </div>
    </section>
    <section class="library" aria-labelledby="library-title">
      <div class="library-heading">
        <div class="library-title"><h2 id="library-title">Bộ sưu tập</h2><span class="count" data-count role="status">${entries.length} artifact</span></div>
        <div class="search">
          <span class="search-icon" aria-hidden="true"></span>
          <input type="search" data-search-input aria-label="Tìm artifact" placeholder="Tìm artifact…">
          <kbd aria-hidden="true">/</kbd>
        </div>
      </div>
      <div class="filters" role="group" aria-label="Lọc theo danh mục">
        <button type="button" aria-pressed="true" data-filter="">Tất cả</button>
        ${categories.map((name) => `<button type="button" aria-pressed="false" data-filter="${escape(name)}">${escape(name)}</button>`).join('')}
      </div>
      <div class="grid">${entries.map(card).join('')}</div>
      <div class="empty" data-empty ${entries.length ? 'hidden' : ''}>
        <p>${entries.length ? 'Không tìm thấy artifact phù hợp.' : 'Thư viện chưa có artifact.'}</p>
        ${entries.length ? '<button type="button" class="button" data-reset>Xóa bộ lọc</button>' : ''}
      </div>
    </section>
  </main>
  <dialog class="dialog" data-add-dialog aria-labelledby="add-title">
    <form method="dialog"><button class="button close" aria-label="Đóng">×</button></form>
    <h2 id="add-title">Thêm artifact</h2>
    <p>Gửi yêu cầu sau cho Codex trong repo. Bạn có thể dùng tệp HTML hoặc link HTTPS đã triển khai.</p>
    <blockquote data-prompt>Thêm artifact này vào Codex Gallery bằng tệp HTML độc lập hoặc link HTTPS. Đặt tên, mô tả và danh mục, rồi kiểm tra build và cập nhật repo.</blockquote>
    <div class="dialog-actions">
      <button class="button primary" type="button" data-copy-prompt>Sao chép yêu cầu</button>
      <a class="button" href="${repository}#thêm-artifact" target="_blank" rel="noopener noreferrer">Hướng dẫn ↗</a>
    </div>
  </dialog>`, '<button type="button" class="button primary" data-open-add><span aria-hidden="true">+</span> Thêm artifact</button>');

function detail(entry) {
  const url = entry.url ? new URL(entry.url) : null;
  const title = escape(entry.title);
  const open = url
    ? `<a class="button primary" href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">Mở artifact ↗</a>`
    : `<a class="button" href="${previewPath(entry)}" download="${entry.slug}.html">Tải HTML</a>`;
  const preview = url
    ? `<div class="external"><div class="generic-preview" aria-hidden="true">↗</div><h2>${escape(url.hostname)}</h2><p>Artifact này được mở trên trang gốc.</p>${open}</div>`
    : `<div class="frame-wrap"><iframe src="${previewPath(entry)}" title="${title}" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe></div>`;

  return page(`${entry.title} · Codex Gallery`, entry.description, `
    <main class="shell detail">
      <a class="back" href="/">← Bộ sưu tập</a>
      <div class="detail-heading">
        <div><span class="category">${escape(entry.category)}</span><h1>${title}</h1><p>${escape(entry.description)}</p></div>
        <div class="detail-actions">${url ? '' : open}<button type="button" class="button primary" data-copy-link>Sao chép link</button></div>
      </div>
      ${preview}
    </main>`);
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const asset of ['style.css', 'app.js']) {
  await copyFile(new URL(`../site/${asset}`, import.meta.url), new URL(asset, output));
}
await writeFile(new URL('index.html', output), home);
await writeFile(new URL('404.html', output), page('Không tìm thấy · Codex Gallery', 'Trang không tồn tại.',
  '<main class="shell detail"><div class="empty"><h1>Không tìm thấy trang</h1><a class="button" href="/">Về bộ sưu tập</a></div></main>'));

for (const entry of entries) {
  const directory = new URL(artifactPath(entry).slice(1), output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), detail(entry));
  if (!entry.url) {
    const preview = new URL(previewPath(entry).slice(1), output);
    await mkdir(preview, { recursive: true });
    await copyFile(artifactFile(entry.slug), new URL('index.html', preview));
  }
}
console.log(`Đã build Codex Gallery với ${entries.length} artifact.`);
