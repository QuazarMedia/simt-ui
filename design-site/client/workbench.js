// Live component study on /common: a clearable field (C13) and a pending action
// (C12). Local demonstration only; nothing is sent or saved.
export function init() {
  const form = document.querySelector('[data-demo-form]');
  const input = form.querySelector('[data-clearable-input]');
  const clear = form.querySelector('[data-clear-input]');
  const button = form.querySelector('[data-loading-button]');
  const status = form.querySelector('[data-demo-status]');
  const reset = form.querySelector('[data-reset-demo]');
  let pending = false;
  let timer = 0;
  const syncClear = () => {
    clear.hidden = !input.value || input.disabled || input.readOnly;
  };
  const idle = () => {
    clearTimeout(timer);
    pending = false;
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
    input.disabled = false;
    syncClear();
  };
  input.addEventListener('input', syncClear);
  clear.addEventListener('click', () => {
    input.value = '';
    syncClear();
    input.focus();
    status.textContent = 'Target name cleared.';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    if (!input.value.trim()) {
      status.textContent = 'Enter a target name with at least one visible character.';
      input.focus();
      return;
    }
    pending = true;
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    input.disabled = true;
    syncClear();
    status.textContent = 'Demonstrating the pending state…';
    timer = setTimeout(() => {
      idle();
      status.textContent = 'Demo complete. Target name retained locally; no data was sent or saved.';
    }, 650);
  });
  reset.addEventListener('click', () => {
    idle();
    input.value = 'Riverside lookout';
    syncClear();
    input.focus();
    status.textContent = 'Demo reset. Ready to try.';
  });
  for (const control of [input, button, clear, reset]) control.disabled = false;
  syncClear();
  window.addEventListener('pagehide', idle);
}
