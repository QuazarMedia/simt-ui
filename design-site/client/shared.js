// State and helpers every client module shares. ES modules are singletons, so
// the core and each lazily loaded feature read and write the same theme, motion
// tier and toast through this one instance.
export const rootEl = document.documentElement;

// The live region stays in the accessibility tree for the life of the page: a
// region that is unhidden and filled in the same task is announced unreliably,
// because some screen readers only observe changes to a region they already
// know about (C16, C19). It is hidden visually between messages instead.
const toastEl = document.querySelector('[data-design-toast]');
let toastTimer = 0;
if (toastEl) {
  toastEl.hidden = false;
  toastEl.dataset.state = 'idle';
}
export function notify(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.dataset.state = 'shown';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.dataset.state = 'idle';
    toastEl.textContent = '';
  }, 2400);
}

// A modal dialog passes its own `report`.
export function copyText(value, label = value, report = notify) {
  if (!navigator.clipboard?.writeText) return report(label);
  navigator.clipboard.writeText(value).then(
    () => report(`Copied ${label}`),
    () => report(label),
  );
}

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {}
};

// Motion tier (C17). `system` runs Full unless the reader's own preference asks
// for less; Reduced and Static are explicit choices that persist.
const MOTION_KEY = 'simt:design-motion';
export const MOTION_TIERS = ['system', 'reduced', 'static'];
const motionListeners = new Set();
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
export const motion = {
  get choice() {
    return rootEl.dataset.motion || 'system';
  },
  // The tier that actually applies once `system` is resolved.
  get effective() {
    const chosen = this.choice;
    if (chosen === 'static' || chosen === 'reduced') return chosen;
    return prefersStill.matches ? 'reduced' : 'full';
  },
  set(tier) {
    if (!MOTION_TIERS.includes(tier)) return;
    rootEl.dataset.motion = tier;
    write(MOTION_KEY, tier === 'system' ? null : tier);
    motionListeners.forEach((fn) => fn(tier));
  },
  subscribe(fn) {
    motionListeners.add(fn);
    fn(this.choice);
    return () => motionListeners.delete(fn);
  },
};
prefersStill.addEventListener('change', () => motionListeners.forEach((fn) => fn(motion.choice)));

// targetAcquired (C31): a deep-linked or searched-for rule, or a choice the
// reader just made, is acquired once and never in a loop (C03). Its ring scales
// past rest and settles while its opacity resolves (controls.less); under Static
// it settles at once, which for a ring that rests invisible is no ring at all.
export function acquire(element) {
  if (!element) return;
  element.classList.remove('is-acquired');
  if (motion.effective === 'static') return;
  void element.offsetWidth;
  element.classList.add('is-acquired');
  element.addEventListener('animationend', () => element.classList.remove('is-acquired'), { once: true });
}

// Theme profile (C06): an explicit choice persists and wins over the system,
// including a choice that happens to equal the current system theme; only
// "Follow system" removes it. An earlier version dropped an explicit Deep Space
// on a dark OS, so the page turned Daylight when the OS did.
const THEME_KEY = 'simt:design-theme';
const lightQuery = matchMedia('(prefers-color-scheme: light)');
const themeListeners = new Set();
// profileShift (C06, C31): web-ui owns the change, so this site and every page
// built on the package reveal a chosen profile the same way. Listeners run in the
// update, so no control shows the new choice on the old surface. The module loads
// when a reader reaches for a profile control; if it cannot, the choice still
// lands, at once.
let shifter;
const loadShift = () =>
  (shifter ??= import('/libraries/web-ui/runtime/src/profile-shift.mjs').then(
    (module) => module.shiftProfile,
    () => (commit) => commit(),
  ));
for (const type of ['pointerover', 'focusin'])
  document.addEventListener(type, ({ target }) => target.closest?.('.theme-picker, [data-set-theme]') && loadShift(), { passive: true });
let turn = 0;
export const theme = {
  get choice() {
    return rootEl.dataset.cosmosTheme || '';
  },
  get system() {
    return lightQuery.matches ? 'daylight' : 'deepSpace';
  },
  get effective() {
    return this.choice || this.system;
  },
  // `from` is the control that chose the profile, when one did.
  set(name, from) {
    const mine = ++turn;
    const commit = () => {
      // A later choice already landed or is on its way.
      if (mine !== turn) return;
      if (name) rootEl.dataset.cosmosTheme = name;
      else delete rootEl.dataset.cosmosTheme;
      themeListeners.forEach((fn) => fn(this.effective, this.choice));
    };
    write(THEME_KEY, name || null);
    if (this.effective === (name || this.system)) commit();
    else loadShift().then((shiftProfile) => shiftProfile(commit, { from, motion: motion.effective }));
  },
  subscribe(fn) {
    themeListeners.add(fn);
    fn(this.effective, this.choice);
    return () => themeListeners.delete(fn);
  },
};
lightQuery.addEventListener('change', () => {
  if (!theme.choice) themeListeners.forEach((fn) => fn(theme.effective, theme.choice));
});
