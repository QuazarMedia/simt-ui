import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { initScrollToTop, renderScrollToTop } from "@simt-dev/web-ui";

function eventTarget() {
  const listeners = new Map();
  return {
    listeners,
    addEventListener(type, handler, options) {
      const entries = listeners.get(type) ?? [];
      entries.push({ handler, options });
      listeners.set(type, entries);
    },
    removeEventListener(type, handler) {
      listeners.set(type, (listeners.get(type) ?? []).filter((entry) => entry.handler !== handler));
    },
    dispatch(type) {
      for (const { handler } of listeners.get(type) ?? []) handler();
    },
  };
}

function harness({ scrollY = 0, scrollHeight = 3000, innerHeight = 1000, reduced = false } = {}) {
  const button = { hidden: false, ...eventTarget() };
  const frames = new Map();
  let frameId = 0;
  const calls = [];
  const focusCalls = [];
  const media = { matches: reduced };
  const root = { dataset: {} };
  const document = {
    documentElement: { scrollHeight },
    body: { scrollHeight },
  };
  const view = {
    innerHeight,
    scrollY,
    ...eventTarget(),
    requestAnimationFrame(callback) {
      const id = ++frameId;
      frames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
    matchMedia() {
      return media;
    },
    scrollTo(options) {
      calls.push(options);
      this.scrollY = options.top;
    },
  };
  const observers = [];
  class Observer {
    constructor(callback) {
      this.callback = callback;
      this.targets = [];
      this.disconnected = false;
      observers.push(this);
    }
    observe(target) {
      this.targets.push(target);
    }
    disconnect() {
      this.disconnected = true;
    }
  }
  const focusTarget = {
    focus(options) {
      focusCalls.push(options);
    },
  };
  const flush = () => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback());
  };
  return {
    button,
    calls,
    document,
    observers,
    focusCalls,
    focusTarget,
    frames,
    flush,
    media,
    root,
    view,
  };
}

function initialize(state, options = {}) {
  return initScrollToTop(state.button, {
    focusTarget: state.focusTarget,
    root: state.root,
    view: state.view,
    document: state.document,
    requestFrame: state.view.requestAnimationFrame,
    cancelFrame: state.view.cancelAnimationFrame,
    media: state.media,
    ...options,
  });
}

describe("renderScrollToTop", () => {
  it("renders one named native button that is hidden until initialized", () => {
    const html = renderScrollToTop({ label: "Back to top" });
    assert.match(html, /^<button type="button" class="scroll-to-top scroll-to-top--end"/);
    assert.match(html, /data-scroll-to-top hidden aria-label="Back to top"/);
    assert.match(html, /<svg[^>]*aria-hidden="true"[^>]*focusable="false"/);
    assert.doesNotMatch(html, /\sid=|onclick=|onload=|javascript:/i);
  });

  it("supports logical start placement and escapes localized labels", () => {
    const html = renderScrollToTop({ label: 'العودة إلى الأعلى "<>&', placement: "start" });
    assert.match(html, /scroll-to-top--start/);
    assert.match(html, /aria-label="العودة إلى الأعلى &quot;&lt;&gt;&amp;"/);
  });

  it("rejects missing labels and unsupported placements", () => {
    assert.throws(() => renderScrollToTop(), /non-empty string/);
    assert.throws(() => renderScrollToTop({ label: " " }), /non-empty string/);
    assert.throws(() => renderScrollToTop({ label: "Top", placement: "left" }), /placement/);
  });
});

describe("initScrollToTop", () => {
  it("synchronizes initial visibility and reveals after twenty percent of scrollable height", () => {
    const state = harness();
    initialize(state);
    assert.equal(state.button.hidden, true);
    state.view.scrollY = 401;
    state.view.dispatch("scroll");
    assert.equal(state.frames.size, 1);
    state.flush();
    assert.equal(state.button.hidden, false);
    state.view.scrollY = 400;
    state.view.dispatch("scroll");
    state.flush();
    assert.equal(state.button.hidden, true);
  });

  it("keeps short documents hidden and responds to viewport and content resizing", () => {
    const state = harness({ scrollHeight: 800, innerHeight: 1000 });
    const Observer = class {
      constructor(callback) {
        this.callback = callback;
        this.targets = [];
        state.observers.push(this);
      }
      observe(target) {
        this.targets.push(target);
      }
      disconnect() {
        this.disconnected = true;
      }
    };
    initialize(state, { Observer });
    assert.equal(state.button.hidden, true);
    assert.deepEqual(state.observers[0].targets, [state.document.documentElement, state.document.body]);
    state.document.body.scrollHeight = 1800;
    state.observers[0].callback();
    state.flush();
    assert.equal(state.button.hidden, true);
    state.view.scrollY = 300;
    state.view.dispatch("scroll");
    state.flush();
    assert.equal(state.button.hidden, false);
    state.view.innerHeight = 1800;
    state.view.dispatch("resize");
    state.flush();
    assert.equal(state.button.hidden, true);
  });

  it("batches passive scroll updates and accepts a custom threshold", () => {
    const state = harness();
    initialize(state, { threshold: 0.5 });
    state.view.dispatch("scroll");
    state.view.dispatch("scroll");
    assert.equal(state.frames.size, 1);
    assert.deepEqual(state.view.listeners.get("scroll")[0].options, { passive: true });
    state.view.scrollY = 1000;
    state.flush();
    assert.equal(state.button.hidden, true);
    state.view.scrollY = 1001;
    state.view.dispatch("scroll");
    state.flush();
    assert.equal(state.button.hidden, false);
  });

  it("focuses the top target without scrolling before a smooth return", () => {
    const state = harness({ scrollY: 900 });
    initialize(state);
    state.view.dispatch("scroll");
    state.flush();
    state.button.dispatch("click");
    assert.deepEqual(state.focusCalls, [{ preventScroll: true }]);
    assert.deepEqual(state.calls, [{ top: 0, behavior: "smooth" }]);
    assert.equal(state.frames.size, 1);
    state.flush();
    assert.equal(state.button.hidden, true);
  });

  it("uses instant scrolling for reduced, static and live system motion preferences", () => {
    for (const setup of [
      (state) => { state.root.dataset.motion = "reduced"; },
      (state) => { state.root.dataset.motion = "static"; },
      (state) => { state.media.matches = true; },
    ]) {
      const state = harness();
      setup(state);
      initialize(state);
      state.button.dispatch("click");
      assert.deepEqual(state.calls, [{ top: 0, behavior: "instant" }]);
    }
    const state = harness();
    initialize(state);
    state.media.matches = true;
    state.button.dispatch("click");
    assert.deepEqual(state.calls, [{ top: 0, behavior: "instant" }]);
  });

  it("removes listeners, pending frames and observers on cleanup", () => {
    const state = harness();
    const Observer = class {
      constructor(callback) {
        this.callback = callback;
        state.observers.push(this);
      }
      observe() {}
      disconnect() {
        this.disconnected = true;
      }
    };
    const cleanup = initialize(state, { Observer });
    state.view.dispatch("scroll");
    assert.equal(state.frames.size, 1);
    cleanup();
    assert.equal(state.frames.size, 0);
    assert.equal(state.observers[0].disconnected, true);
    assert.equal(state.view.listeners.get("scroll").length, 0);
    assert.equal(state.view.listeners.get("resize").length, 0);
    assert.equal(state.button.listeners.get("click").length, 0);
    assert.equal(state.button.hidden, true);
    cleanup();
  });

  it("is null-safe and idempotent until cleanup", () => {
    assert.doesNotThrow(() => initScrollToTop(null));
    const state = harness();
    const Observer = class {
      constructor() {
        state.observers.push(this);
      }
      observe() {}
      disconnect() {}
    };
    const first = initialize(state, { Observer });
    const second = initialize(state, { Observer });
    assert.equal(first, second);
    assert.equal(state.observers.length, 1);
    assert.equal(state.button.listeners.get("click").length, 1);
    first();
    const third = initialize(state, { Observer });
    assert.notEqual(third, first);
    assert.equal(state.observers.length, 2);
    third();
  });

  it("rejects thresholds outside the documented range", () => {
    const state = harness();
    for (const threshold of [-0.1, 1.1, Number.NaN]) {
      assert.throws(() => initialize(state, { threshold }), /threshold/);
    }
  });
});
