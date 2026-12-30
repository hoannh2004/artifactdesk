(() => {
  const key = 'artifactdesk.theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let theme = 'system';
  let options = [];
  let switches = [];

  function apply(value) {
    theme = value === 'light' || value === 'dark' ? value : 'system';
    const dark = theme === 'dark' || (theme === 'system' && system.matches);
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121212' : '#f6f6f6');
    for (const option of options) option.setAttribute('aria-pressed', String(option.dataset.themeOption === theme));
    for (const button of switches) button.setAttribute('aria-checked', String(dark));
  }

  function choose(value) {
    if (value === theme) return;
    apply(value);
    try { localStorage.setItem(key, theme); } catch { /* The choice still applies to this page. */ }
  }

  function bindSwitch(button) {
    const moon = button.querySelector('.moon');
    let drag = null;
    let frame = 0;
    let dragged = false;

    button.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      // Đo một lần, kể cả khi người dùng kéo giữa lúc nút còn đang trượt.
      const track = button.getBoundingClientRect();
      const thumb = moon.getBoundingClientRect();
      const travel = track.width - track.height;
      const start = thumb.left - track.left - (track.height - thumb.width) / 2;
      drag = { id: event.pointerId, x: event.clientX, start, travel };
      dragged = false;
      button.setPointerCapture(event.pointerId);
    });

    function phase(event) {
      const delta = event.clientX - drag.x;
      return Math.max(0, Math.min(1, (drag.start + delta) / drag.travel));
    }

    button.addEventListener('pointermove', (event) => {
      if (event.pointerId !== drag?.id || (!dragged && Math.abs(event.clientX - drag.x) < 4)) return;
      dragged = true;
      drag.phase = phase(event);
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        button.toggleAttribute('data-dragging', true);
        button.style.setProperty('--phase', drag.phase);
      });
    });

    function finish(event) {
      if (event.pointerId !== drag?.id) return;
      cancelAnimationFrame(frame);
      frame = 0;
      if (dragged && event.type === 'pointerup') choose(phase(event) >= .5 ? 'dark' : 'light');
      drag = null;
      button.removeAttribute('data-dragging');
      button.style.removeProperty('--phase');
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, finish);
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      choose(event.key === 'ArrowRight' ? 'dark' : 'light');
    });
    button.addEventListener('click', (event) => {
      // Sau khi kéo, bỏ qua click tổng hợp nhưng vẫn nhận Enter/Space.
      if (dragged && event.detail) return;
      choose(button.getAttribute('aria-checked') === 'true' ? 'light' : 'dark');
    });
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
      option.addEventListener('click', () => choose(option.dataset.themeOption));
    }
    switches = [...document.querySelectorAll('.eclipse')];
    for (const button of switches) bindSwitch(button);
    apply(theme);
  });
})();
