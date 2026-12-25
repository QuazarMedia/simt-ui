// profileShift (SIMT Design C06, C31): the one way a page changes theme. The new
// theme grows in a circle from the control that chose it to the farthest corner
// of the window. With no control it resolves over the old one in opacity, and
// under reduced motion it does so briefly, with nothing growing. The module
// carries its own rules as an adopted sheet, so a page gets the behavior whether
// or not it loads styles.css, and a style-src policy has nothing to allow.
export const PROFILE_SHIFT_CSS = `
[data-profile-shift] *,
[data-profile-shift] *::before,
[data-profile-shift] *::after { view-transition-name: none !important; }
[data-profile-shift]::view-transition-group(root) { animation: none; }
[data-profile-shift]::view-transition-old(root) { animation: profile-shift-out var(--profile-shift-duration) var(--ease-standard, cubic-bezier(0.2, 0, 0.2, 1)) both; }
[data-profile-shift]::view-transition-new(root) { animation: profile-shift-in var(--profile-shift-duration) var(--ease-standard, cubic-bezier(0.2, 0, 0.2, 1)) both; }
[data-profile-shift="resolve"] { --profile-shift-duration: var(--motion-state, 300ms); }
[data-profile-shift="reduced"] { --profile-shift-duration: var(--motion-feedback, 150ms); }
[data-profile-shift="reveal"]::view-transition-old(root) { animation: none; mix-blend-mode: normal; }
[data-profile-shift="reveal"]::view-transition-new(root) { animation: profile-shift-reveal var(--motion-context, 500ms) var(--ease-entrance, cubic-bezier(0.16, 0.84, 0.44, 1)) both; mix-blend-mode: normal; }
@keyframes profile-shift-out { to { opacity: 0; } }
@keyframes profile-shift-in { from { opacity: 0; } }
@keyframes profile-shift-reveal {
  from { clip-path: circle(0 at var(--shift-x) var(--shift-y)); }
  to { clip-path: circle(var(--shift-r) at var(--shift-x) var(--shift-y)); }
}
`;

const adopted = new WeakSet();
const running = new WeakMap();

function adoptRules(document, view) {
  if (adopted.has(document) || !view.CSSStyleSheet || !document.adoptedStyleSheets) return;
  const sheet = new view.CSSStyleSheet();
  sheet.replaceSync(PROFILE_SHIFT_CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  adopted.add(document);
}

function motionTier(root, view) {
  const chosen = root.dataset.motion;
  if (chosen === "static" || chosen === "reduced" || chosen === "full") return chosen;
  return view.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full";
}

/**
 * Runs `commit`, which applies the new theme, inside the transition. `from` is
 * the control that chose it. Static motion, and a browser without same-document
 * view transitions, apply the theme at once.
 */
export function shiftProfile(commit, { from = null, document = globalThis.document, root = document?.documentElement, view = globalThis, motion } = {}) {
  const tier = motion ?? (root ? motionTier(root, view) : "static");
  if (tier === "static" || !document?.startViewTransition) {
    commit();
    return;
  }
  adoptRules(document, view);
  const box = tier === "full" ? from?.getBoundingClientRect() : null;
  if (box) {
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, view.innerWidth - x), Math.max(y, view.innerHeight - y));
    root.style.setProperty("--shift-x", `${Math.round(x)}px`);
    root.style.setProperty("--shift-y", `${Math.round(y)}px`);
    root.style.setProperty("--shift-r", `${Math.ceil(radius)}px`);
  }
  root.dataset.profileShift = box ? "reveal" : tier === "reduced" ? "reduced" : "resolve";
  const shift = document.startViewTransition(commit);
  running.set(root, shift);
  // A shift the next choice interrupts rejects `ready`; its choice still landed.
  shift.ready.catch(() => {});
  const settle = () => {
    if (running.get(root) === shift) delete root.dataset.profileShift;
  };
  shift.finished.then(settle, settle);
}
