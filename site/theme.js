(() => {
  const key = 'artifactdesk.theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let theme = 'system';
  let select;

  function apply(value) {
    theme = value === 'light' || value === 'dark' ? value : 'system';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', theme === 'dark' || (theme === 'system' && system.matches) ? '#111c2b' : '#f5faff'
    );
    if (select) select.value = theme;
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

  document.addEventListener('DOMContentLoaded', () => {
    select = document.querySelector('[data-theme-select]');
    if (!select) return;
    select.value = theme;
    select.addEventListener('change', () => {
      apply(select.value);
      try { localStorage.setItem(key, theme); } catch { /* The choice still applies to this page. */ }
    });
  });
})();
