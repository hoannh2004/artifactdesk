(() => {
  const key = 'artifactdesk.theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let theme = 'system';
  let options = [];

  function apply(value) {
    theme = value === 'light' || value === 'dark' ? value : 'system';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', theme === 'dark' || (theme === 'system' && system.matches) ? '#121212' : '#f6f6f6'
    );
    for (const option of options) option.setAttribute('aria-pressed', String(option.dataset.themeOption === theme));
  }

  try {
    apply(localStorage.getItem(key));
  } catch {
    apply(theme);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  system.addEventListener('change', () => { if (theme === 'system') apply(theme); });

  // Đổi ngôn ngữ là mở trang khác, nên nhớ chỗ đang xem để trang mới hiện đúng chỗ đó và bỏ hiệu ứng mở đầu.
  const placeKey = 'artifactdesk.place';
  const blocks = () => [...document.querySelectorAll('main > *, .type-art')];
  let place = null;
  try {
    place = JSON.parse(sessionStorage.getItem(placeKey));
    sessionStorage.removeItem(placeKey);
  } catch { /* Trang vẫn mở bình thường, chỉ là ở đầu trang. */ }
  if (place) document.documentElement.dataset.switched = '';

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[lang]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const list = blocks();
    const middle = window.innerHeight / 2;
    const block = list.find((item) => item === link.parentElement) ?? list.find((item) => {
      const { top, bottom } = item.getBoundingClientRect();
      return top <= middle && bottom >= middle;
    });
    const value = { index: list.indexOf(block), top: block?.getBoundingClientRect().top, scroll: window.scrollY };
    try { sessionStorage.setItem(placeKey, JSON.stringify(value)); } catch { /* Như trên. */ }
  });

  document.addEventListener('DOMContentLoaded', () => {
    const block = place?.scroll > 0 && blocks()[place.index];
    if (block) window.scrollBy({ top: block.getBoundingClientRect().top - place.top, behavior: 'instant' });
    options = [...document.querySelectorAll('[data-theme-option]')];
    for (const option of options) {
      option.addEventListener('click', () => {
        apply(option.dataset.themeOption);
        try { localStorage.setItem(key, theme); } catch { /* The choice still applies to this page. */ }
      });
    }
    apply(theme);
  });
})();
