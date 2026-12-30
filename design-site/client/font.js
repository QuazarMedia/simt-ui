import { copyText } from './shared.js';
import { revealCopyButtons } from './snippets.js';

// The Font page. Everything on it reads without script: the tester is two plain
// text fields, every family's panel is there and the character set is a list.
// This module adds the tester's controls, one family at a time behind tabs, the
// loupe that shows one character in every weight, and the copy buttons.

const press = (buttons, pressed, attribute = 'aria-pressed') => {
  for (const button of buttons) button.setAttribute(attribute, String(button === pressed));
};

function testerField(field) {
  const text = field.querySelector('textarea');
  const family = field.querySelector('[data-family]');
  const weight = field.querySelector('[data-weight]');
  const size = field.querySelector('[data-size]');
  const sizeValue = field.querySelector('[data-size-value]');
  const set = (name, value) => field.style.setProperty(name, value);
  weight.addEventListener('change', () => set('--weight', weight.value));
  family.addEventListener('change', () => {
    set('--face', family.value);
    const weights = JSON.parse(family.selectedOptions[0].dataset.weights);
    // The nearest weight the new family has to the one that was showing.
    const distance = ([value]) => Math.abs(value - weight.value);
    const [nearest] = weights.reduce((best, next) => (distance(next) < distance(best) ? next : best));
    weight.replaceChildren(...weights.map(([value, label]) => new Option(label, value, false, value === nearest)));
    set('--weight', nearest);
  });
  size.addEventListener('input', () => {
    set('--size', `${size.value}px`);
    sizeValue.textContent = `${size.value} px`;
  });
  field.querySelector('[data-tester-controls]').hidden = false;
  return [field.dataset.testerField, text];
}

function tester() {
  const group = document.querySelector('[data-samples]');
  if (!group) return;
  const samples = JSON.parse(group.dataset.samples);
  const fields = [...document.querySelectorAll('[data-tester-field]')].map(testerField);
  const buttons = [...group.querySelectorAll('[data-sample]')];
  for (const button of buttons)
    button.addEventListener('click', () => {
      for (const [kind, text] of fields) text.value = samples[button.dataset.sample][kind];
      press(buttons, button);
    });
  // Once the reader writes their own text, no sample is the one showing.
  for (const [, text] of fields) text.addEventListener('input', () => press(buttons, null));
  group.hidden = false;
}

// One family's panel at a time; the character set and the loupe follow it.
function families() {
  const list = document.querySelector('[data-family-tabs]');
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const show = (tab) => {
    press(tabs, tab, 'aria-selected');
    tabs.forEach((other, i) => {
      other.tabIndex = other === tab ? 0 : -1;
      panels[i].hidden = other !== tab;
    });
    const panel = tab.getAttribute('aria-controls');
    for (const set of document.querySelectorAll('[data-character-set]')) {
      const loupes = [...set.querySelectorAll('[data-loupe-set]')];
      if (!loupes.some((loupe) => loupe.dataset.loupeSet === panel)) continue;
      set.style.setProperty('--face', tab.dataset.face);
      for (const loupe of loupes) loupe.hidden = loupe.dataset.loupeSet !== panel;
    }
  };
  panels.forEach((panel, i) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabs[i].id);
    panel.tabIndex = 0;
  });
  for (const tab of tabs) tab.addEventListener('click', () => show(tab));
  list.addEventListener('keydown', (event) => {
    const forward = getComputedStyle(list).direction === 'rtl' ? -1 : 1;
    const at = tabs.indexOf(event.target);
    const to = { ArrowRight: at + forward, ArrowLeft: at - forward, Home: 0, End: tabs.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    show(next);
    next.focus();
  });
  show(tabs[0]);
  list.hidden = false;
}

// The character set becomes one listbox per group: a single tab stop each, the
// arrow keys move through it by cell and by row, and the loupe shows the
// active character. A pointer over a cell shows it as well.
function glyphs(browser, b) {
  const loupe = browser.querySelector('[data-glyph-loupe]');
  const samples = [...loupe.querySelectorAll('[data-loupe-glyph]')];
  const code = loupe.querySelector('[data-loupe-code]');
  const show = (cell) => {
    for (const sample of samples) sample.textContent = cell.textContent;
    code.textContent = `U+${cell.dataset.cp}`;
  };
  for (const [g, grid] of [...browser.querySelectorAll('.glyph-grid')].entries()) {
    const cells = [...grid.children];
    grid.setAttribute('role', 'listbox');
    grid.tabIndex = 0;
    cells.forEach((cell, i) => {
      cell.id = `glyph-${b}-${g}-${i}`;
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

export function init() {
  tester();
  families();
  document.querySelectorAll('[data-glyph-browser]').forEach(glyphs);
  revealCopyButtons(document.querySelector('[data-font-page]'));
}
