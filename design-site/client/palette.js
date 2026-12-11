import { normalizeRuleId, reveal, wordStart } from './find.js';
import { acquire, copyText, motion, notify, rootEl, theme } from './shared.js';

// The palette's styles are a sheet of their own (styles/sheets/palette.less),
// fetched with this module on intent rather than paid for by every page. The
// module settles once the sheet has loaded or failed, so the dialog never opens
// unstyled, and a failed sheet still leaves a working native dialog.
await new Promise((resolve) => {
  const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/styles/palette.css' });
  sheet.addEventListener('load', resolve, { once: true });
  sheet.addEventListener('error', resolve, { once: true });
  document.head.append(sheet);
});

// The command palette (A14) in one native modal layer (C15): a visible title, a
// Close action, Escape, an inert background and focus returned on close. The
// index is fetched once; filtering is local and instant. Results are built with
// DOM APIs only, never with markup strings, so index text is always text.

const GROUPS = [
  ['rule', 'Rules'],
  ['section', 'Sections'],
  ['page', 'Pages'],
  ['component', 'Components'],
  ['token', 'Tokens'],
  ['resource', 'Downloads'],
  ['action', 'Actions'],
];
const TYPE_WEIGHT = { rule: 6, section: 5, page: 5, component: 3, token: 3, resource: 2, action: 2 };
const LIMIT = 60;

const el = (tag, attributes = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === false || value === undefined || value === null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.filter(Boolean));
  return node;
};

// Wrap every word-start match in `text` in <mark>, as text nodes and elements.
function marked(text, words) {
  const fragment = document.createDocumentFragment();
  if (!words.length || !text) {
    fragment.append(text ?? '');
    return fragment;
  }
  const hits = [];
  for (const word of words) {
    for (const hit of text.matchAll(wordStart(word, 'giu'))) hits.push([hit.index, hit.index + hit[0].length]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  let cursor = 0;
  for (const [start, end] of hits) {
    if (start < cursor) continue;
    fragment.append(text.slice(cursor, start), el('mark', { text: text.slice(start, end) }));
    cursor = end;
  }
  fragment.append(text.slice(cursor));
  return fragment;
}

// A window of `text` around its first match, so a hit deep in a requirement is visible.
function snippet(text, words, size = 140) {
  if (!text) return '';
  const lower = text.toLowerCase();
  const first = Math.min(...words.map((word) => lower.indexOf(word)).filter((at) => at >= 0));
  if (!Number.isFinite(first) || first < size * 0.6) return text.length > size ? `${text.slice(0, size).trimEnd()}…` : text;
  const start = Math.max(0, text.lastIndexOf(' ', first - 30) + 1);
  return `…${text.slice(start, start + size).trimEnd()}${start + size < text.length ? '…' : ''}`;
}

function actions() {
  const here = `${location.origin}${location.pathname}`;
  const markdown = document.querySelector('.local-export')?.getAttribute('href') ?? document.querySelector('.header-download')?.getAttribute('href');
  const profiles = [...document.querySelectorAll('[data-theme-select] option')].map((option) => [option.value, option.textContent]);
  return [
    ...profiles.map(([value, label]) => ({
      type: 'action',
      title: value ? `Theme: ${label}` : 'Theme: follow the system',
      text: value ? 'Persist this profile as an explicit choice (C06)' : 'Remove the explicit choice',
      run: () => {
        theme.set(value);
        notify(value ? `Theme profile: ${label}` : 'Theme follows the system');
      },
      active: () => theme.choice === value,
    })),
    ...[
      ['system', 'Motion: follow the system', 'Full unless the system asks for reduced motion'],
      ['reduced', 'Motion: Reduced', 'No spatial travel or ambient loops (C17)'],
      ['static', 'Motion: Static', 'Final states applied immediately (C17)'],
    ].map(([tier, title, text]) => ({
      type: 'action',
      title,
      text,
      run: () => {
        motion.set(tier);
        notify(title);
      },
      active: () => motion.choice === tier,
    })),
    {
      type: 'action',
      title: rootEl.dir === 'rtl' ? 'Direction: left to right' : 'Direction: right to left',
      text: 'Preview logical layout mirroring for this visit (C20)',
      run: () => {
        rootEl.dir = rootEl.dir === 'rtl' ? 'ltr' : 'rtl';
        notify(`Direction: ${rootEl.dir.toUpperCase()}`);
      },
    },
    { type: 'action', title: 'Copy link to this page', text: here, run: () => copyText(here, 'page link') },
    ...(markdown ? [{ type: 'action', title: 'Open this page as Markdown', text: markdown, url: markdown }] : []),
    { type: 'action', title: 'Back to top', text: 'Scroll to the start of the page', run: () => scrollTo({ top: 0 }) },
  ];
}

// Word starts outrank the middle of a word in every field, and a word found
// only inside another word still matches, last, so an odd query is never empty.
function score(entry, patterns, ruleId) {
  if (ruleId) return entry.id === ruleId ? 1000 : -1;
  const title = entry.title;
  const meta = `${entry.id ?? ''} ${entry.part ?? ''} ${entry.section ?? ''} ${entry.value ?? ''}`;
  const body = `${entry.text ?? ''} ${entry.acceptance ?? ''}`;
  let total = TYPE_WEIGHT[entry.type] ?? 1;
  for (const { word, pattern } of patterns) {
    if (title.toLowerCase().startsWith(word)) total += 30;
    else if (pattern.test(title)) total += 22;
    else if (pattern.test(meta)) total += 10;
    else if (pattern.test(body)) total += 4 + Math.min(3, body.match(wordStart(word, 'giu')).length - 1);
    else if (`${title} ${meta} ${body}`.toLowerCase().includes(word)) total += 1;
    else return -1;
  }
  return total;
}

export async function createPalette({ indexUrl, opener }) {
  const titleId = 'palette-title';
  const input = el('input', {
    class: 'palette-input',
    type: 'text',
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'palette-list',
    'aria-autocomplete': 'list',
    'aria-describedby': 'palette-hint',
    'aria-labelledby': titleId,
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
    placeholder: 'A rule like C5, words like focus ring, a token, or > for actions',
  });
  const list = el('ul', { class: 'palette-list', id: 'palette-list', role: 'listbox', 'aria-label': 'Results' });
  const preview = el('aside', { class: 'palette-preview', 'aria-live': 'off', hidden: true });
  const status = el('p', { class: 'palette-status', role: 'status' });
  const close = el('button', { class: 'palette-close', type: 'button', 'aria-label': 'Close search' }, el('kbd', { text: 'Esc' }));
  const dialog = el(
    'dialog',
    { class: 'palette', 'aria-labelledby': titleId },
    el(
      'div',
      { class: 'palette-frame' },
      el(
        'header',
        { class: 'palette-head' },
        el('span', { class: 'palette-aperture', 'aria-hidden': 'true' }),
        el('h2', { class: 'palette-title', id: titleId, text: 'Search SIMT Design' }),
        close,
      ),
      el('div', { class: 'palette-field' }, input),
      el('div', { class: 'palette-body' }, list, preview),
      el(
        'footer',
        { class: 'palette-foot', id: 'palette-hint' },
        el('span', {}, el('kbd', { text: '↑' }), el('kbd', { text: '↓' }), ' move'),
        el('span', {}, el('kbd', { text: '↵' }), ' open'),
        el('span', {}, el('kbd', { text: '⇧' }), el('kbd', { text: '↵' }), ' copy link'),
        el('span', {}, el('kbd', { text: '>' }), ' actions'),
        status,
      ),
    ),
  );
  document.body.append(dialog);

  let entries = [];
  let results = [];
  let active = 0;
  let since = '';
  let currentWords = [];
  let returnFocus = null;
  let focusHandled = false;
  // A failed load is retried on the next open rather than remembered (C16).
  const load = () =>
    fetch(indexUrl, { credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((index) => {
        entries = index.entries;
        since = index.since ?? '';
        dialog.querySelector('.palette-title').textContent = `Search SIMT Design ${index.edition}`;
        return true;
      })
      .catch(() => false);
  let loading = load();

  const option = (entry, index, words) => {
    const id = `palette-option-${index}`;
    const badge =
      entry.type === 'rule'
        ? el('span', { class: 'palette-id', 'data-level': entry.level, text: entry.id })
        : entry.type === 'token'
          ? el('span', {
              class: 'palette-swatch',
              'aria-hidden': 'true',
              style: entry.value ? `--swatch:${entry.value}` : `--swatch:var(--gradient-${entry.gradient})`,
            })
          : el('span', { class: `palette-glyph palette-glyph-${entry.type}`, 'aria-hidden': 'true' });
    const sub =
      entry.type === 'rule'
        ? `${entry.part} · ${entry.section}`
        : entry.type === 'token'
          ? `${entry.value ?? 'gradient'} · ${entry.text}`
          : (entry.part ?? snippet(entry.text, words, 90));
    const item = el(
      'li',
      { class: 'palette-option', id, role: 'option', 'aria-selected': String(index === active), 'data-type': entry.type },
      badge,
      el(
        'span',
        { class: 'palette-text' },
        el('span', { class: 'palette-name' }, marked(entry.title, words)),
        el('span', { class: 'palette-sub' }, marked(sub, words)),
      ),
      entry.change ? el('span', { class: 'palette-change', 'data-change': entry.change, text: entry.change.charAt(0).toUpperCase() + entry.change.slice(1) }) : null,
      entry.active?.() ? el('span', { class: 'palette-current', text: 'Current' }) : null,
    );
    item.addEventListener('pointermove', () => {
      if (active !== index) select(index, { scroll: false });
    });
    item.addEventListener('click', (event) => run(entry, event));
    return item;
  };

  const showPreview = (entry, words) => {
    if (!entry || entry.type !== 'rule') {
      preview.hidden = true;
      preview.replaceChildren();
      return;
    }
    preview.hidden = false;
    preview.replaceChildren(
      el('p', { class: 'palette-preview-kicker', text: `${entry.id} · ${entry.level.toUpperCase()} · ${entry.part}` }),
      el('h3', {}, marked(entry.title, words)),
      el('p', {}, marked(entry.text, words)),
      el('p', { class: 'palette-preview-acceptance' }, el('strong', { text: 'Acceptance ' }), marked(entry.acceptance, words)),
    );
  };

  const select = (index, { scroll = true } = {}) => {
    const items = list.querySelectorAll('[role="option"]');
    if (!items.length) {
      input.removeAttribute('aria-activedescendant');
      showPreview(null);
      return;
    }
    active = (index + items.length) % items.length;
    items.forEach((item, at) => item.setAttribute('aria-selected', String(at === active)));
    input.setAttribute('aria-activedescendant', items[active].id);
    if (scroll) items[active].scrollIntoView({ block: 'nearest' });
    showPreview(results[active], currentWords);
  };

  // The results a query adds arrive with listReveal; a result that was already
  // listed stays where it is, so typing never makes the list flicker.
  const resultKey = (entry) => `${entry.type}:${entry.id ?? entry.href ?? entry.title}`;
  let listed = new Set();
  const render = () => {
    const raw = input.value.trim();
    const actionMode = raw.startsWith('>');
    const query = actionMode ? raw.slice(1).trim() : raw;
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const ruleId = !actionMode && words.length === 1 ? normalizeRuleId(words[0]) : null;
    currentWords = ruleId ? [] : words;
    const patterns = words.map((word) => ({ word, pattern: wordStart(word) }));
    const pool = actionMode ? actions() : !words.length ? defaults() : [...entries, ...actions()];
    results = (words.length
      ? pool.map((entry) => [entry, score(entry, patterns, ruleId)]).filter(([, value]) => value >= 0).sort((a, b) => b[1] - a[1]).map(([entry]) => entry)
      : pool
    ).slice(0, LIMIT);
    // Grouped presentation, in a stable group order; navigation follows it.
    const browsing = !words.length && !actionMode;
    const grouped = GROUPS.map(([type, label]) => [
      browsing && type === 'rule' && since ? `New and revised since ${since}` : label,
      results.filter((entry) => entry.type === type),
    ]).filter(([, group]) => group.length);
    if (browsing) grouped.sort((a, b) => (a[0] === 'Pages' ? -1 : b[0] === 'Pages' ? 1 : 0));
    results = grouped.flatMap(([, group]) => group);
    active = 0;
    let index = 0;
    list.replaceChildren(
      ...grouped.map(([label, group]) => {
        const labelId = `palette-group-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        return el(
          'li',
          { role: 'presentation', class: 'palette-group' },
          el('p', { class: 'palette-group-label', id: labelId, 'aria-hidden': 'true', text: label }),
          el('ul', { role: 'group', 'aria-labelledby': labelId }, ...group.map((entry) => option(entry, index++, currentWords))),
        );
      }),
    );
    if (!results.length) {
      list.append(
        el(
          'li',
          { class: 'palette-empty', role: 'presentation' },
          el('strong', { text: entries.length || actionMode ? 'Nothing matches.' : 'The index did not load.' }),
          ' ',
          entries.length || actionMode
            ? 'Try fewer words, a rule ID such as C05, or > for actions.'
            : 'Every page still reads without it; reopen search to try again.',
        ),
      );
    }
    const options = [...list.querySelectorAll('[role="option"]')];
    reveal(options.filter((node, at) => !listed.has(resultKey(results[at]))), list);
    listed = new Set(results.map(resultKey));
    status.textContent = results.length ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'No results';
    select(0);
  };

  const defaults = () => {
    const pages = entries.filter((entry) => entry.type === 'page');
    const changed = entries.filter((entry) => entry.type === 'rule' && entry.change);
    const handy = actions().filter((action) => /^(Copy|Open)/.test(action.title));
    return [...pages, ...changed, ...handy];
  };

  const go = (url) => {
    const target = new URL(url, location.href);
    focusHandled = false;
    dialog.close();
    if (target.pathname === location.pathname && target.hash) {
      const node = document.getElementById(decodeURIComponent(target.hash.slice(1)));
      if (location.hash === target.hash) {
        node?.scrollIntoView({ block: 'start' });
        acquire(node);
      } else location.hash = target.hash;
      // Focus follows the reader to the destination instead of returning to
      // the trigger in the header (C19).
      if (node) {
        if (!node.matches('a, button, input, [tabindex]')) node.setAttribute('tabindex', '-1');
        node.focus({ preventScroll: true });
        focusHandled = true;
      }
    } else location.assign(target.href);
  };

  const run = (entry, event) => {
    if (!entry) return;
    const link = entry.url ? new URL(entry.url, location.href).href : null;
    if (event?.shiftKey && (link || entry.copy)) {
      copyText(link ?? entry.copy, link ? `${entry.id ?? entry.title} link` : entry.copy);
      return;
    }
    if ((event?.metaKey || event?.ctrlKey) && link) {
      window.open(link, '_blank', 'noopener');
      return;
    }
    if (entry.type === 'token') {
      dialog.close();
      copyText(entry.copy);
      return;
    }
    if (entry.run) {
      dialog.close();
      entry.run();
      return;
    }
    if (link) go(link);
  };

  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      select(active + (event.key === 'ArrowDown' ? 1 : -1));
    } else if (event.key === 'Home' && event.ctrlKey) select(0);
    else if (event.key === 'End' && event.ctrlKey) select(-1);
    else if (event.key === 'Enter') {
      event.preventDefault();
      run(results[active], event);
    }
  });
  close.addEventListener('click', () => dialog.close());
  // A press that starts and ends on the backdrop dismisses; a text selection
  // dragged out of the field does not (safe dismissal, C15).
  let downOnBackdrop = false;
  dialog.addEventListener('pointerdown', (event) => {
    downOnBackdrop = event.target === dialog;
  });
  dialog.addEventListener('click', (event) => {
    if (downOnBackdrop && event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    opener?.setAttribute('aria-expanded', 'false');
    rootEl.removeAttribute('data-palette-open');
    if (!focusHandled) (returnFocus?.isConnected ? returnFocus : opener)?.focus({ preventScroll: true });
    focusHandled = false;
    listed = new Set();
  });

  return {
    // A caller may hand over a query, such as a page filter that found nothing.
    async open(query) {
      if (typeof query === 'string') input.value = query;
      if (dialog.open) return input.select();
      returnFocus = document.activeElement;
      opener?.setAttribute('aria-expanded', 'true');
      rootEl.dataset.paletteOpen = '';
      dialog.showModal();
      input.focus();
      status.textContent = entries.length ? '' : 'Loading the index…';
      if (!(await loading)) loading = load();
      await loading;
      render();
      input.select();
    },
  };
}
