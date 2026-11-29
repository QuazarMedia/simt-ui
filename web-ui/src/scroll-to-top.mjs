const noop = () => {};
const initializers = new WeakMap();

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );

export function renderScrollToTop({ label, placement = "end" } = {}) {
  if (typeof label !== "string" || !label.trim()) {
    throw new TypeError("Scroll-to-top label must be a non-empty string");
  }
  if (!["start", "end"].includes(placement)) {
    throw new TypeError('Scroll-to-top placement must be "start" or "end"');
  }
  return `<button type="button" class="scroll-to-top scroll-to-top--${placement}" data-scroll-to-top hidden aria-label="${escapeHtml(label)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 15 6-6 6 6"/></svg></button>`;
}

export function initScrollToTop(
  button,
  {
    focusTarget,
    threshold = 0.2,
    root,
    view = globalThis.window,
    document = view?.document ?? globalThis.document,
    requestFrame = view?.requestAnimationFrame?.bind(view),
    cancelFrame = view?.cancelAnimationFrame?.bind(view),
    Observer = globalThis.ResizeObserver,
    media = view?.matchMedia?.("(prefers-reduced-motion: reduce)"),
  } = {},
) {
  if (!button || !view) return noop;
  const existing = initializers.get(button);
  if (existing) return existing;
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new RangeError("Scroll-to-top threshold must be between 0 and 1");
  }

  const motionRoot = root ?? document?.documentElement;
  let frame = null;
  let disposed = false;

  const syncVisibility = () => {
    const scrollHeight = Math.max(
      document?.documentElement?.scrollHeight ?? 0,
      document?.body?.scrollHeight ?? 0,
    );
    const scrollable = Math.max(0, scrollHeight - view.innerHeight);
    const position = Math.max(0, view.scrollY ?? 0);
    button.hidden = scrollable <= 0 || position <= scrollable * threshold;
  };

  const schedule = () => {
    if (disposed || frame !== null) return;
    if (!requestFrame) {
      syncVisibility();
      return;
    }
    frame = requestFrame(() => {
      frame = null;
      syncVisibility();
    });
  };

  const activate = () => {
    const motion = motionRoot?.dataset?.motion;
    const reduced = motion === "reduced" || motion === "static" || media?.matches;
    focusTarget?.focus?.({ preventScroll: true });
    view.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    schedule();
  };

  const observer = Observer && document?.documentElement
    ? new Observer(schedule)
    : null;
  if (observer) {
    observer.observe(document.documentElement);
    if (document.body) observer.observe(document.body);
  }

  view.addEventListener("scroll", schedule, { passive: true });
  view.addEventListener("resize", schedule, { passive: true });
  button.addEventListener("click", activate);
  syncVisibility();

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (frame !== null) cancelFrame?.(frame);
    observer?.disconnect();
    view.removeEventListener("scroll", schedule);
    view.removeEventListener("resize", schedule);
    button.removeEventListener("click", activate);
    button.hidden = true;
    initializers.delete(button);
  };
  initializers.set(button, cleanup);
  return cleanup;
}
