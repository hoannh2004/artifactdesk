(() => {
  const key = 'artifactdesk.theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let theme = 'system';
  let options = [];

  function apply(value) {
    theme = value === 'light' || value === 'dark' ? value : 'system';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', theme === 'dark' || (theme === 'system' && system.matches) ? '#1a1a19' : '#ffffff'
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

  document.addEventListener('DOMContentLoaded', () => {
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
