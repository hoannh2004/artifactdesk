const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const art = document.querySelector('[data-art]');
const demo = document.querySelector('[data-demo]');

// Bốn hình nghiêng nhẹ theo con trỏ, mỗi hình một độ sâu khác nhau (đặt trong CSS).
if (art && window.matchMedia('(hover: hover)').matches) {
  let frame;
  art.closest('section').addEventListener('pointermove', (event) => {
    if (calm.matches) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const box = art.getBoundingClientRect();
      art.style.setProperty('--x', ((event.clientX - box.left) / box.width - .5).toFixed(3));
      art.style.setProperty('--y', ((event.clientY - box.top) / box.height - .5).toFixed(3));
    });
  });
}

function plain(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd').trim().replace(/\s+/g, ' ');
}

if (demo) {
  const search = demo.querySelector('input');
  const types = [...demo.querySelectorAll('[data-demo-type]')];
  const items = [...demo.querySelectorAll('li')];
  const none = demo.querySelector('[data-demo-none]');
  let type = '';
  let touched = false;

  function update() {
    const before = new Map(items.filter((item) => !item.hidden).map((item) => [item, item.getBoundingClientRect()]));
    const query = plain(search.value);
    for (const item of items) {
      item.hidden = !((!type || item.dataset.type === type) && plain(item.textContent).includes(query));
    }
    for (const button of types) button.setAttribute('aria-pressed', String(button.dataset.demoType === type));
    none.textContent = items.every((item) => item.hidden) ? none.dataset.message : '';
    if (calm.matches) return;
    // Mục còn lại trượt từ chỗ cũ sang chỗ mới, mục vừa hiện thì phóng nhẹ lên.
    for (const item of items.filter((entry) => !entry.hidden)) {
      const from = before.get(item);
      const to = item.getBoundingClientRect();
      if (!from) item.animate([{ opacity: 0, transform: 'scale(.92)' }, {}], { duration: 260, easing: 'ease-out' });
      else if (from.x !== to.x || from.y !== to.y) {
        item.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: 'none' }],
          { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      }
    }
  }

  search.addEventListener('input', () => { touched = true; update(); });
  search.addEventListener('focus', () => {
    if (!touched && search.value) { search.value = ''; update(); }
    touched = true;
  });
  for (const button of types) {
    button.addEventListener('click', () => {
      touched = true;
      type = button.dataset.demoType;
      update();
    });
  }

  // Tự gõ ví dụ một lần khi phần này hiện ra rồi xóa đi. Dừng ngay khi người xem bắt đầu dùng.
  const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
  const watcher = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    if (calm.matches || touched) return;
    const { example } = demo.dataset;
    const steps = [...example].map((_, index) => example.slice(0, index + 1));
    await wait(700);
    for (const value of [...steps, '']) {
      if (value === '') await wait(2200);
      if (touched) return;
      search.value = value;
      update();
      await wait(110);
    }
  }, { threshold: .6 });
  watcher.observe(demo.querySelector('.demo-stage'));
}
