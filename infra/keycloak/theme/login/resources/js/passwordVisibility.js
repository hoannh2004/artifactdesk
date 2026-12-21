// Tên tệp phải giữ nguyên: các trang kế thừa từ theme gốc của Keycloak cũng nạp tệp này.
const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="m4 4 16 16"/></svg>';

for (const button of document.querySelectorAll('[data-password-toggle]')) {
  const input = document.getElementById(button.getAttribute('aria-controls'));
  const caps = document.querySelector(`[data-caps-for="${input.id}"]`);
  button.innerHTML = eye;
  button.addEventListener('click', () => {
    const shown = input.type === 'password';
    input.type = shown ? 'text' : 'password';
    button.toggleAttribute('data-shown', shown);
    button.setAttribute('aria-label', shown ? button.dataset.labelHide : button.dataset.labelShow);
  });
  if (!caps) continue;
  input.addEventListener('keyup', (event) => { caps.hidden = !event.getModifierState('CapsLock'); });
  input.addEventListener('blur', () => { caps.hidden = true; });
}

for (const rule of document.querySelectorAll('[data-rule-for]')) {
  const input = document.getElementById(rule.dataset.ruleFor);
  input.addEventListener('input', () => rule.toggleAttribute('data-met', input.value.length >= Number(rule.dataset.min)));
}
