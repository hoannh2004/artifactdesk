const search = document.querySelector('[data-search-input]');
const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('[data-card]')];
const count = document.querySelector('[data-count]');
const empty = document.querySelector('[data-empty]');
const dialog = document.querySelector('[data-add-dialog]');
const toast = document.querySelector('[data-toast]');
let category = '';
let toastTimer;

function normalize(value) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}

function updateGallery() {
  const query = normalize(search.value.trim()).replace(/\s+/g, ' ');
  let visible = 0;
  for (const card of cards) {
    const haystack = normalize(card.dataset.search);
    const matchesCategory = !category || card.dataset.category === category;
    const matchesSearch = haystack.includes(query);
    card.hidden = !(matchesCategory && matchesSearch);
    if (!card.hidden) visible += 1;
  }
  for (const filter of filters) {
    filter.setAttribute('aria-pressed', String(filter.dataset.filter === category));
  }
  count.textContent = `${visible} ${visible === 1 ? count.dataset.singular : count.dataset.plural}`;
  empty.hidden = visible > 0;
}

function status(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

async function copy(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    const original = button.dataset.original ?? button.textContent;
    button.dataset.original = original;
    button.textContent = toast.dataset.copied;
    if (button.copyTimer) clearTimeout(button.copyTimer);
    button.copyTimer = setTimeout(() => { button.textContent = original; }, 1800);
    status(toast.dataset.copyStatus);
  } catch {
    window.prompt(toast.dataset.manualCopy, value);
  }
}

if (search) {
  search.addEventListener('input', updateGallery);
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      category = filter.dataset.filter;
      updateGallery();
    });
  }
  document.querySelector('[data-reset]')?.addEventListener('click', () => {
    search.value = '';
    category = '';
    updateGallery();
    search.focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && !dialog.open && !event.ctrlKey && !event.metaKey &&
        !event.altKey && !event.target.matches('input, textarea, [contenteditable]')) {
      event.preventDefault();
      search.focus();
    }
  });
}

document.querySelector('[data-open-add]')?.addEventListener('click', () => dialog.showModal());
document.querySelector('[data-copy-prompt]')?.addEventListener('click', (event) => {
  copy(document.querySelector('[data-prompt]').textContent, event.currentTarget);
});
document.querySelector('[data-copy-link]')?.addEventListener('click', (event) => {
  copy(new URL(window.location.pathname, window.location.origin).href, event.currentTarget);
});
