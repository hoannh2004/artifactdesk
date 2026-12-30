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

  // Dùng chung cho hai thanh trượt. Chỉ đo khi nhấn và chỉ vẽ một lần mỗi khung hình.
  function bindDrag(control, measure, select) {
    let drag = null;
    let frame = 0;
    let dragged = false;

    control.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || drag) return;
      const { start, travel } = measure(event);
      if (travel <= 0) return;
      drag = { id: event.pointerId, x: event.clientX, start, travel };
      dragged = false;
      // Giữ đích của lần bấm thường là liên kết, kể cả khi bấm lên cờ.
      (event.target.closest('a') ?? control).setPointerCapture(event.pointerId);
    });

    function phase(event) {
      const delta = event.clientX - drag.x;
      return Math.max(0, Math.min(1, (drag.start + delta) / drag.travel));
    }

    control.addEventListener('pointermove', (event) => {
      if (event.pointerId !== drag?.id || (!dragged && Math.abs(event.clientX - drag.x) < 4)) return;
      dragged = true;
      drag.phase = phase(event);
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        control.toggleAttribute('data-dragging', true);
        control.style.setProperty('--phase', drag.phase);
      });
    });

    function finish(event) {
      if (event.pointerId !== drag?.id) return;
      cancelAnimationFrame(frame);
      frame = 0;
      const commit = dragged && event.type === 'pointerup';
      const right = phase(event) >= .5;
      drag = null;
      control.removeAttribute('data-dragging');
      control.style.removeProperty('--phase');
      if (commit) select(right);
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) control.addEventListener(name, finish);
    control.addEventListener('click', (event) => {
      // Chặn click phát sinh sau khi kéo, vẫn cho phép bàn phím và mở tab mới.
      if (!dragged || !event.detail || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  function bindSwitch(button) {
    const moon = button.querySelector('.moon');
    bindDrag(button, () => {
      const track = button.getBoundingClientRect();
      const thumb = moon.getBoundingClientRect();
      const travel = track.width - track.height;
      const start = thumb.left - track.left - (track.height - thumb.width) / 2;
      return { start, travel };
    }, (right) => choose(right ? 'dark' : 'light'));
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      choose(event.key === 'ArrowRight' ? 'dark' : 'light');
    });
    button.addEventListener('click', () => {
      choose(button.getAttribute('aria-checked') === 'true' ? 'light' : 'dark');
    });
  }

  function bindLanguages(control) {
    const links = [...control.querySelectorAll('a[lang]')];
    const current = links.findIndex(link => link.hasAttribute('aria-current'));
    if (links.length !== 2 || current < 0) return;
    control.addEventListener('dragstart', event => event.preventDefault());
    bindDrag(control, (event) => {
      const left = links[0].getBoundingClientRect();
      const travel = links[1].getBoundingClientRect().left - left.left;
      const start = links[current].contains(event.target) ? current * travel : event.clientX - left.left - left.width / 2;
      return { start, travel };
    }, (right) => {
      // Dùng liên kết hiện tại để giữ nguyên đường dẫn, tham số đăng ký và mục thư viện.
      if (Number(right) !== current) links[Number(right)].click();
    });
    control.addEventListener('click', (event) => {
      const target = links.indexOf(event.target.closest('a'));
      if (target < 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (target === current) event.preventDefault();
      else control.style.setProperty('--phase', target);
    });
    // Chỉ đặt lại khi quay về từ bộ nhớ đệm. Lần tải đầu có thể kết thúc khi đang kéo.
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) control.style.removeProperty('--phase');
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
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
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
    for (const control of document.querySelectorAll('.languages, .type-art')) bindLanguages(control);
    options = [...document.querySelectorAll('[data-theme-option]')];
    for (const option of options) {
      option.addEventListener('click', () => choose(option.dataset.themeOption));
    }
    switches = [...document.querySelectorAll('.eclipse')];
    for (const button of switches) bindSwitch(button);
    apply(theme);
  });
})();
