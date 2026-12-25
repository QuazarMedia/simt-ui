import { copyText } from './shared.js';

// The Simt Font page. Everything on it reads without script: the tester is a
// plain text field and the character set is a list. This module adds the
// tester's weight, size and sample controls, the loupe that shows one
// character in every weight, and the copy buttons beside each snippet.

function tester() {
  const field = document.querySelector('[data-tester]');
  const controls = document.querySelector('[data-tester-controls]');
  if (!field || !controls) return;
  const samples = JSON.parse(field.dataset.samples);
  const size = controls.querySelector('[data-size]');
  const sizeValue = controls.querySelector('[data-size-value]');
  const press = (buttons, pressed) => {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === pressed));
  };
  const weights = [...controls.querySelectorAll('[data-weight]')];
  for (const button of weights)
    button.addEventListener('click', () => {
      field.style.setProperty('--tester-weight', button.dataset.weight);
      press(weights, button);
    });
  const sampleButtons = [...controls.querySelectorAll('[data-sample]')];
  for (const button of sampleButtons)
    button.addEventListener('click', () => {
      field.value = samples[button.dataset.sample];
      press(sampleButtons, button);
    });
  // Once the reader writes their own text, no sample is the one showing.
  field.addEventListener('input', () => press(sampleButtons, null));
  size.addEventListener('input', () => {
    field.style.setProperty('--tester-size', `${size.value}px`);
    sizeValue.textContent = `${size.value} px`;
  });
  controls.hidden = false;
}

// The character set becomes one listbox per group: a single tab stop each, the
// arrow keys move through it by cell and by row, and the loupe shows the
// active character. A pointer over a cell shows it as well.
function glyphs() {
  const browser = document.querySelector('[data-glyph-browser]');
  const loupe = browser?.querySelector('[data-glyph-loupe]');
  if (!browser || !loupe) return;
  const light = loupe.querySelector('[data-loupe-light]');
  const regular = loupe.querySelector('[data-loupe-regular]');
  const medium = loupe.querySelector('[data-loupe-medium]');
  const semibold = loupe.querySelector('[data-loupe-semibold]');
  const bold = loupe.querySelector('[data-loupe-bold]');
  const code = loupe.querySelector('[data-loupe-code]');
  const show = (cell) => {
    light.textContent = regular.textContent = medium.textContent = semibold.textContent = bold.textContent = cell.textContent;
    code.textContent = `U+${cell.dataset.cp}`;
  };
  for (const [g, grid] of [...browser.querySelectorAll('.glyph-grid')].entries()) {
    const cells = [...grid.children];
    grid.setAttribute('role', 'listbox');
    grid.tabIndex = 0;
    cells.forEach((cell, i) => {
      cell.id = `glyph-${g}-${i}`;
      cell.setAttribute('role', 'option');
      cell.setAttribute('aria-label', `${cell.textContent.trim()} U+${cell.dataset.cp}`);
      cell.setAttribute('aria-selected', 'false');
    });
    let active = 0;
    const select = (index) => {
      cells[active].setAttribute('aria-selected', 'false');
      active = Math.max(0, Math.min(cells.length - 1, index));
      cells[active].setAttribute('aria-selected', 'true');
      grid.setAttribute('aria-activedescendant', cells[active].id);
      cells[active].scrollIntoView({ block: 'nearest' });
      show(cells[active]);
    };
    grid.addEventListener('focus', () => select(active));
    grid.addEventListener('pointerover', (event) => {
      const cell = event.target.closest('[role="option"]');
      if (cell) show(cell);
    });
    grid.addEventListener('click', (event) => {
      const cell = event.target.closest('[role="option"]');
      if (cell) select(cells.indexOf(cell));
    });
    grid.addEventListener('keydown', (event) => {
      const columns = Math.max(1, Math.round(grid.clientWidth / cells[0].offsetWidth));
      // Left and right follow the grid's own direction, so an Arabic group moves the way it reads.
      const forward = getComputedStyle(grid).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const backward = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
      const step = { [forward]: 1, [backward]: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
      if (step !== undefined) select(active + step);
      else if (event.key === 'Home') select(0);
      else if (event.key === 'End') select(cells.length - 1);
      else if (event.key === 'Enter' || event.key === ' ') copyText(cells[active].textContent, `${cells[active].textContent} (U+${cells[active].dataset.cp})`);
      else return;
      event.preventDefault();
    });
  }
  loupe.hidden = false;
}

function copyButtons() {
  for (const button of document.querySelectorAll('.font-page [data-copy]')) {
    button.addEventListener('click', () => copyText(button.dataset.copy, button.dataset.copyLabel));
    button.hidden = false;
  }
}

export function init() {
  tester();
  glyphs();
  copyButtons();
}
