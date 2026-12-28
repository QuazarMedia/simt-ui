import { copyText } from './shared.js';

/** The Copy buttons beside snippets need script, so they render hidden. */
export function revealCopyButtons(scope) {
  for (const button of scope.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', () => copyText(button.dataset.copy, button.dataset.copyLabel));
    button.hidden = false;
  }
}
