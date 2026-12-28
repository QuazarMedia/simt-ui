import { acquire, copyText, motion, notify, rootEl, theme } from './shared.js';

// The core every page runs. Reading, navigation and downloads need no
// JavaScript; this file adds the shared controls, and each heavier feature is a
// separate module loaded only on a page whose markup asks for it, so a page pays
// for what it shows rather than for the whole site (C32, P09).

// Theme profile (C06), shared by the header picker and the observatory pills.
const themeSelect = document.querySelector('[data-theme-select]');
const themeMeta = [...document.querySelectorAll('meta[name="theme-color"]')];
const themeColors = new Map(
  [...document.querySelectorAll('[data-theme-select] option[value]')]
    .filter((option) => option.value)
    .map((option) => [option.value, option.dataset.color]),
);
// Replaced by web-ui's syncSelect once the header's pickers are drawn.
let repaint = () => {};
// A stored profile this page does not publish is dropped rather than half applied.
if (theme.choice && themeSelect && !themeColors.has(theme.choice)) theme.set('');
theme.subscribe((effective, choice) => {
  if (themeSelect) {
    themeSelect.value = choice;
    repaint(themeSelect);
  }
  // Both media-scoped theme-color tags carry an explicit choice, so the browser
  // chrome matches the page whichever system scheme is active.
  for (const meta of themeMeta) meta.content = (choice && themeColors.get(choice)) || meta.dataset.color || meta.content;
  for (const pill of document.querySelectorAll('[data-set-theme]'))
    pill.setAttribute('aria-pressed', String(pill.dataset.setTheme === effective));
});
themeSelect?.addEventListener('change', () => theme.set(themeSelect.value, themeSelect.parentElement));
for (const pill of document.querySelectorAll('[data-set-theme]')) {
  pill.addEventListener('click', () => {
    theme.set(pill.dataset.setTheme, pill);
    notify(`Theme profile: ${pill.textContent.trim()}`);
  });
}

// Motion tier (C17): one pill pattern wherever the tier can be chosen.
const motionPills = [...document.querySelectorAll('[data-set-motion]')];
motion.subscribe((tier) => {
  for (const pill of motionPills) pill.setAttribute('aria-pressed', String(pill.dataset.setMotion === tier));
});
for (const pill of motionPills) {
  pill.disabled = false;
  pill.addEventListener('click', () => {
    motion.set(pill.dataset.setMotion);
    notify(`Motion tier: ${pill.textContent.trim()}`);
  });
}

// A choice the reader makes is acquired (targetAcquired): the pill a click has
// just turned from unpressed to pressed, whichever control it belongs to. The
// state before the click is read on the way down and compared on the way up,
// after the control's own handler, so a load, a restore or a pill that was
// already pressed never moves; the pressed fill and aria-pressed carry the
// selection, and the ring only says that it changed.
let pressing = null;
document.addEventListener('click', (event) => {
  const pill = event.target.closest?.('.pill[aria-pressed]');
  pressing = pill && pill.getAttribute('aria-pressed') !== 'true' ? pill : null;
}, { capture: true });
document.addEventListener('click', () => {
  if (pressing?.getAttribute('aria-pressed') === 'true') acquire(pressing);
  pressing = null;
});

// Version switcher. Rule and section ids are stable across versions (C22), so
// the reader keeps their place and their filter when they change version.
const versionSelect = document.querySelector('[data-version-select]');
versionSelect?.addEventListener('change', () => {
  if (versionSelect.value) location.assign(`${versionSelect.value}${location.search}${location.hash}`);
});

// Both pickers become web-ui's select once the page is idle. They are native
// selects that work until then, for good when the reader saves data or the module
// cannot load. A picker in use is left alone until the reader leaves it.
const drawPickers = async () => {
  const styled = new Promise((onload, onerror) => {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/styles/select.css', onload, onerror }));
  });
  const [{ initSelect, syncSelect }] = await Promise.all([import('/libraries/web-ui/runtime/src/select.mjs'), styled]);
  repaint = syncSelect;
  for (const select of [versionSelect, themeSelect]) {
    if (select === document.activeElement) select.addEventListener('blur', () => initSelect(select), { once: true });
    else initSelect(select);
  }
};
if (!navigator.connection?.saveData) {
  const idle = () => (window.requestIdleCallback ?? setTimeout)(() => drawPickers().catch(() => {}));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

// Back to top (web-ui). The control is rendered hidden and shows only once the
// reader has scrolled a fifth of the page, so its module loads on the first
// scroll, or at once on a page that opens scrolled, not with the core every
// page waits for. If it cannot load, the control stays hidden, as without script.
const scrollToTop = () =>
  import('/libraries/web-ui/runtime/src/scroll-to-top.mjs')
    .then(({ initScrollToTop }) =>
      initScrollToTop(document.querySelector('[data-scroll-to-top]'), { focusTarget: document.querySelector('.brand') }),
    )
    .catch(() => {});
if (scrollY > 0) scrollToTop();
else addEventListener('scroll', scrollToTop, { once: true, passive: true });

// On a narrow screen the part navigation scrolls sideways, and the current part
// used to sit off-screen. Centre it once, relative to the strip only, so a page
// that opened on an anchor is not scrolled back up to the header.
const currentPart = document.querySelector('.platform-nav > [aria-current]');
const partStrip = currentPart?.closest('.platform-nav');
if (partStrip && partStrip.scrollWidth > partStrip.clientWidth) {
  const strip = partStrip.getBoundingClientRect();
  const item = currentPart.getBoundingClientRect();
  partStrip.scrollBy({ left: item.left + item.width / 2 - (strip.left + strip.width / 2), behavior: 'instant' });
}

// The hero's ambient disc pauses out of view, on hidden tabs and on Save-Data (C27, P10).
const quasar = document.querySelector('.quasar');
if (quasar) {
  const resume = () => {
    quasar.dataset.ambient = document.visibilityState === 'visible' ? 'running' : 'paused';
  };
  if (navigator.connection?.saveData) quasar.dataset.ambient = 'paused';
  else {
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? resume() : (quasar.dataset.ambient = 'paused'))).observe(quasar);
    document.addEventListener('visibilitychange', resume);
  }
}

// The hero drifts in depth under a fine pointer (parallaxDrift). The edition
// publishes the travel each form factor may spend, by the width it starts at;
// a form factor that asks for no fine pointer never moves. The module loads
// only where a fine pointer can use it.
const travel = quasar?.dataset.parallaxTravel && JSON.parse(quasar.dataset.parallaxTravel);
if (travel && matchMedia('(pointer: fine)').matches)
  import('./parallax.js').then(({ parallaxDrift }) => parallaxDrift(quasar.closest('.overview-hero'), (width) => travel.findLast(([from]) => from <= width)[1]), () => {});

// Gradient chips copy their token (Light with a job).
document.addEventListener('click', (event) => {
  const chip = event.target.closest?.('[data-copy-token]');
  if (chip) copyText(chip.dataset.copyToken);
});

// Command palette (A14, C15): Cmd/Ctrl+K anywhere, "/" outside a text field, or
// the visible trigger. The module and its index load on first intent, and a
// hover or focus on the trigger warms them unless the reader saves data (C32).
const paletteOpener = document.querySelector('[data-palette-open]');
let palette = null;
// A module that fails to load (offline, a deploy in between) is forgotten, so
// the next intent tries again rather than replaying the failure (C16).
const loadPalette = () =>
  (palette ??= import('./palette.js')
    .then(({ createPalette }) =>
      createPalette({ indexUrl: paletteOpener?.dataset.paletteIndex ?? '/search.json', opener: paletteOpener }),
    )
    .catch((error) => {
      palette = null;
      throw error;
    }));
const openPalette = (query) =>
  loadPalette()
    .then((instance) => instance.open(query))
    .catch(() => notify('Search could not load. Check the connection and try again.'));
if (paletteOpener) {
  rootEl.dataset.palette = 'ready';
  paletteOpener.addEventListener('click', () => openPalette());
  // A feature module asks for site-wide search without holding the palette.
  document.addEventListener('simt:search', (event) => openPalette(event.detail?.query));
  if (!navigator.connection?.saveData) {
    // Warming is best effort: a failure here is retried when the reader opens it.
    const warm = () => loadPalette().catch(() => {});
    for (const intent of ['pointerenter', 'focus']) paletteOpener.addEventListener(intent, warm, { once: true });
  }
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.altKey) return;
    const typing = event.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
    const chord = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (chord || (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey)) {
      event.preventDefault();
      openPalette();
    }
  });
}

// Features, each loaded only where its markup is present. Every hook is a
// single class or attribute so scripts/verify.js can read the same table and
// hold each route to its JavaScript budget from the generated HTML alone.
const FEATURES = [
  ['.spec-content', './spec-tools.js'],
  ['[data-observatory]', './observatory.js'],
  ['[data-filmstrip]', './filmstrip.js'],
  ['[data-demo-form]', './workbench.js'],
  ['[data-lab]', './lab.js'],
  ['.simt-craft', './craft.js'],
  ['[data-font-page]', './font.js'],
  ['[data-icons-page]', './icons.js'],
];
await Promise.all(
  FEATURES.filter(([hook]) => document.querySelector(hook)).map(([, path]) => import(path).then(({ init }) => init())),
);
