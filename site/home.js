const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const demo = document.querySelector('[data-demo]');
const canHover = window.matchMedia('(hover: hover)').matches;

// Mặt bàn: đồ vật dạt ra khỏi con trỏ, kéo và ném được, rồi trôi về chỗ cũ như gắn lò xo.
// Chỗ của từng món nằm trong CSS, ở đây chỉ tính phần lệch so với chỗ đó.
const desk = document.querySelector('[data-desk]');
if (desk) {
  const field = desk.querySelector('.pieces');
  const tidy = desk.querySelector('[data-tidy]');
  const labels = [tidy.textContent, tidy.dataset.on];
  const reach = 190;
  let pointer = null;
  let held = null;
  let finger = null;
  let frame = 0;
  let last = 0;

  const pieces = [...field.querySelectorAll('[data-piece]')].map((element, index) => ({
    element, depth: 10 + (index * 7) % 23, x: 0, y: 0, turn: 0, speedX: 0, speedY: 0, spin: 0
  }));

  function place({ element, x, y, turn }) {
    element.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(calc(var(--turn) + ${turn.toFixed(2)}deg))`;
  }

  function move(now) {
    const time = Math.min(2, (now - last) / 16.7 || 1);
    last = now;
    const { offsetWidth: width, offsetHeight: height } = field;
    let busy = Boolean(held);
    for (const piece of pieces) {
      const homeX = piece.element.offsetLeft;
      const homeY = piece.element.offsetTop;
      if (piece === held) {
        const x = pointer.x - homeX - piece.gripX;
        const y = pointer.y - homeY - piece.gripY;
        piece.speedX = (x - piece.x) / time;
        piece.speedY = (y - piece.y) / time;
        piece.x = x;
        piece.y = y;
        piece.turn += (Math.max(-24, Math.min(24, piece.speedX * 1.4)) - piece.turn) * .14 * time;
        place(piece);
        continue;
      }
      let targetX = 0;
      let targetY = 0;
      if (pointer) {
        targetX = (pointer.x / width - .5) * -piece.depth;
        targetY = (pointer.y / height - .5) * -piece.depth;
        const awayX = homeX + piece.x - pointer.x;
        const awayY = homeY + piece.y - pointer.y;
        const distance = Math.hypot(awayX, awayY) || 1;
        if (!held && distance < reach) {
          const push = (1 - distance / reach) ** 2 * 7 * time;
          piece.speedX += awayX / distance * push;
          piece.speedY += awayY / distance * push;
          piece.spin += awayX / distance * push * .16;
        }
      }
      piece.speedX = (piece.speedX + (targetX - piece.x) * .035 * time) * .88 ** time;
      piece.speedY = (piece.speedY + (targetY - piece.y) * .035 * time) * .88 ** time;
      piece.spin = (piece.spin - piece.turn * .04 * time) * .88 ** time;
      piece.x += piece.speedX * time;
      piece.y += piece.speedY * time;
      piece.turn += piece.spin * time;
      place(piece);
      busy ||= Math.abs(piece.speedX) + Math.abs(piece.speedY) + Math.abs(piece.spin) > .03;
    }
    frame = busy ? requestAnimationFrame(move) : 0;
  }

  function wake() {
    if (frame || calm.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(move);
  }

  function track(event) {
    if (held && event.pointerId !== finger) return;
    const box = field.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    wake();
  }

  function drop() {
    held?.element.removeAttribute('data-held');
    held = null;
  }

  if (canHover) {
    desk.addEventListener('pointermove', (event) => { if (event.pointerType !== 'touch' || held) track(event); });
    desk.addEventListener('pointerleave', () => { if (!held) { pointer = null; wake(); } });
  } else {
    field.addEventListener('pointermove', (event) => { if (held) track(event); });
  }
  for (const piece of pieces) {
    piece.element.addEventListener('pointerdown', (event) => {
      if (calm.matches || event.button || held) return;
      track(event);
      held = piece;
      finger = event.pointerId;
      piece.gripX = pointer.x - piece.element.offsetLeft - piece.x;
      piece.gripY = pointer.y - piece.element.offsetTop - piece.y;
      piece.element.setPointerCapture(event.pointerId);
      piece.element.setAttribute('data-held', '');
      wake();
    });
    for (const name of ['pointerup', 'pointercancel']) {
      piece.element.addEventListener(name, (event) => {
        if (piece !== held || event.pointerId !== finger) return;
        drop();
        if (event.pointerType === 'touch') pointer = null;
        wake();
      });
    }
  }

  tidy.addEventListener('click', () => {
    const on = desk.toggleAttribute('data-tidied');
    tidy.textContent = labels[Number(on)];
    wake();
  });

  // Lúc mở trang, mọi thứ trượt từ ngoài vào bàn. Vừa đổi ngôn ngữ thì đứng yên tại chỗ.
  if (!calm.matches && !('switched' in document.documentElement.dataset)) {
    for (const piece of pieces) {
      const fromLeft = piece.element.offsetLeft - field.offsetWidth / 2;
      const fromTop = piece.element.offsetTop - field.offsetHeight / 2;
      const distance = Math.hypot(fromLeft, fromTop) || 1;
      piece.x = fromLeft / distance * 520;
      piece.y = fromTop / distance * 520;
      piece.turn = fromLeft > 0 ? 70 : -70;
      place(piece);
    }
    wake();
  }
}

// Tấm màu nghiêng theo con trỏ, hình lớn phía sau bám theo.
if (canHover) {
  for (const panel of document.querySelectorAll('[data-lean]')) {
    panel.addEventListener('pointermove', (event) => {
      if (calm.matches) return;
      const box = panel.getBoundingClientRect();
      panel.setAttribute('data-near', '');
      panel.style.setProperty('--left', `${(event.clientX - box.left).toFixed()}px`);
      panel.style.setProperty('--top', `${(event.clientY - box.top).toFixed()}px`);
      panel.style.setProperty('--x', ((event.clientX - box.left) / box.width - .5).toFixed(3));
      panel.style.setProperty('--y', ((event.clientY - box.top) / box.height - .5).toFixed(3));
    });
    panel.addEventListener('pointerleave', () => {
      panel.removeAttribute('data-near');
      for (const name of ['--left', '--top', '--x', '--y']) panel.style.removeProperty(name);
    });
  }

  // Quầng sáng chạy qua các thẻ mẫu.
  demo?.querySelector('.demo-stage').addEventListener('pointermove', (event) => {
    for (const item of demo.querySelectorAll('li')) {
      const box = item.getBoundingClientRect();
      item.style.setProperty('--left', `${(event.clientX - box.left).toFixed()}px`);
      item.style.setProperty('--top', `${(event.clientY - box.top).toFixed()}px`);
    }
  });

  // Bốn hình cuối trang nhô lên khi con trỏ tới gần.
  const closing = document.querySelector('[data-closing]');
  const keys = closing ? [...closing.querySelectorAll('.shape')] : [];
  closing?.addEventListener('pointermove', (event) => {
    if (calm.matches) return;
    const row = closing.querySelector('.closing-shapes').getBoundingClientRect();
    keys.forEach((key, index) => {
      const gap = (event.clientX - row.left) / row.width * keys.length - index - .5;
      key.style.setProperty('--lift', Math.max(0, 1 - Math.abs(gap) / 1.6).toFixed(3));
      key.style.setProperty('--lean', `${Math.max(-1, Math.min(1, gap)) * 9}deg`);
    });
  });
  closing?.addEventListener('pointerleave', () => {
    for (const key of keys) for (const name of ['--lift', '--lean']) key.style.removeProperty(name);
  });
}

// Bốn tệp mẫu chạy qua từng bước dữ liệu, chỉ khi đang nằm trong màn hình.
const panels = document.querySelector('[data-panels]');
if (panels) {
  const pause = document.querySelector('[data-panels-pause]');
  const pace = { document: 1300, slides: 2800, sheet: 2600, design: 2200 };
  let playing = !calm.matches;

  function count(element, to) {
    const from = Number(element.textContent);
    const start = performance.now();
    const run = element.run = (element.run ?? 0) + 1;
    requestAnimationFrame(function frame(now) {
      if (element.run !== run) return;
      const progress = Math.min(1, Math.max(0, now - start) / 700);
      element.textContent = Math.round(from + (to - from) * (1 - (1 - progress) ** 3));
      if (progress < 1) requestAnimationFrame(frame);
    });
  }

  function turn(element, on) {
    element.toggleAttribute('data-on', on);
    if (element.matches('button')) element.setAttribute('aria-pressed', String(on));
  }

  function fill(mock, step) {
    mock.dataset.step = step;
    for (const element of mock.querySelectorAll('[data-values]')) {
      const value = Number(element.dataset.values.split(',')[step] ?? 0);
      element.style.setProperty('--value', value);
      if ('count' in element.dataset && !calm.matches) count(element, value);
      else if (element.matches('b, dd')) element.textContent = value;
    }
  }

  function show(mock, step) {
    for (const element of mock.querySelectorAll('[data-from]')) turn(element, step >= Number(element.dataset.from));
    for (const element of mock.querySelectorAll('[data-only]')) turn(element, step === Number(element.dataset.only));
    fill(mock, step);
  }

  // Các tấm chồng lên nhau, nên chỉ tấm trên cùng tự chạy: tấm cuối cùng đã lên quá nửa màn hình.
  const all = [...panels.querySelectorAll('.panel')];
  const isOnTop = (panel) => panel === all.findLast((item) => item.getBoundingClientRect().top <= window.innerHeight * .6);

  // Tệp nào vừa được bấm thì thôi tự chạy, tới khi cuộn đi rồi quay lại.
  const held = new Set();
  const visible = new Set();
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    }
  }, { threshold: .35 });

  for (const mock of panels.querySelectorAll('[data-mock]')) {
    const panel = mock.closest('.panel');
    const { type } = panel.dataset;
    const steps = type === 'document' ? 6 : type === 'sheet' ? 3 : 4;
    show(mock, calm.matches && type === 'document' ? 3 : 0);
    watcher.observe(mock);
    const next = () => show(mock, (Number(mock.dataset.step) + 1) % steps);
    setInterval(() => {
      if (!visible.has(mock) || !isOnTop(panel)) held.delete(mock);
      else if (playing && !document.hidden && !held.has(mock)) next();
    }, pace[type]);
    mock.addEventListener('click', (event) => {
      const target = event.target.closest('button, [data-next]');
      if (!target) return;
      held.add(mock);
      if ('next' in target.dataset) next();
      else if ('only' in target.dataset) show(mock, Number(target.dataset.only));
      else {
        turn(target, !target.hasAttribute('data-on'));
        fill(mock, mock.querySelectorAll('[data-from][data-on]').length - 1);
      }
    });
  }

  // Đi bằng bàn phím vào tấm nào thì cuộn về đúng tấm đó, không để nút đang chọn nằm dưới tấm khác.
  panels.addEventListener('focusin', ({ target }) => {
    const panel = target.closest('.panel');
    if (!target.matches(':focus-visible') || getComputedStyle(panel).position !== 'sticky') return;
    requestAnimationFrame(() => {
      const gap = parseFloat(getComputedStyle(panels).rowGap);
      const before = all.slice(0, all.indexOf(panel)).reduce((sum, item) => sum + item.offsetHeight + gap, 0);
      const top = panels.getBoundingClientRect().top + window.scrollY + before - parseFloat(getComputedStyle(panel).top);
      window.scrollTo({ top, behavior: 'instant' });
    });
  });

  const mark = () => pause.setAttribute('aria-pressed', String(!playing));
  pause.addEventListener('click', () => { playing = !playing; held.clear(); mark(); });
  mark();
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
    // Đã đo chỗ đang đứng, giờ bỏ chuyển động dở dang để chỗ mới đo được đúng.
    for (const item of items) for (const animation of item.getAnimations()) animation.cancel();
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
      // So tâm với tâm, vì thẻ đang phóng dở thì góc của nó lệch đi.
      const x = from && from.x + from.width / 2 - to.x - to.width / 2;
      const y = from && from.y + from.height / 2 - to.y - to.height / 2;
      if (!from) item.animate([{ opacity: 0, transform: 'scale(.92)' }, {}], { duration: 260, easing: 'ease-out' });
      else if (x || y) {
        item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
          { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      }
    }
  }

  // Người xem bắt đầu dùng thì xóa chữ đang tự gõ dở.
  function takeOver() {
    if (!touched) search.value = '';
    touched = true;
  }

  search.addEventListener('input', () => { touched = true; update(); });
  search.addEventListener('focus', () => {
    const typed = !touched && search.value;
    takeOver();
    if (typed) update();
  });
  for (const button of types) {
    button.addEventListener('click', () => {
      takeOver();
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
