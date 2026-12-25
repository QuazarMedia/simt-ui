import assert from "node:assert/strict";
import { test } from "node:test";
import { initTheme } from "../src/preferences.mjs";
import { PROFILE_SHIFT_CSS, shiftProfile } from "../src/profile-shift.mjs";

// A page 1000 x 800 whose transitions run their update when the test says so.
const page = ({ motion, reduce = false } = {}) => {
  const styles = new Map();
  const shifts = [];
  const root = { dataset: motion ? { motion } : {}, style: { setProperty: (name, value) => styles.set(name, value) } };
  const document = {
    documentElement: root,
    adoptedStyleSheets: [],
    querySelectorAll: () => [],
    querySelector: () => null,
    startViewTransition(update) {
      let finish;
      const finished = new Promise((resolve) => { finish = resolve; });
      shifts.push({ update, finish });
      return { ready: Promise.reject(new Error("skipped")), finished };
    },
  };
  class CSSStyleSheet { replaceSync(text) { this.text = text; } }
  const view = { innerWidth: 1000, innerHeight: 800, CSSStyleSheet, matchMedia: () => ({ matches: reduce }) };
  return { root, document, view, styles, shifts };
};
const control = { getBoundingClientRect: () => ({ left: 880, top: 20, width: 40, height: 40 }) };

test("a chosen theme grows from its control's centre to the farthest corner", async () => {
  const { root, document, view, styles, shifts } = page({ motion: "full" });
  let applied = 0;
  shiftProfile(() => { applied += 1; }, { from: control, document, view });
  assert.equal(applied, 0, "the change belongs to the transition's update");
  assert.equal(root.dataset.profileShift, "reveal");
  assert.deepEqual([...styles.values()], ["900px", "40px", `${Math.ceil(Math.hypot(900, 760))}px`]);
  shifts[0].update();
  shifts[0].finish();
  await new Promise(setImmediate);
  assert.equal(applied, 1);
  assert.equal(Object.hasOwn(root.dataset, "profileShift"), false);
});

test("nothing grows without a control or under reduced motion, and static applies at once", () => {
  const run = (options, from = control) => {
    const context = page(options);
    let applied = 0;
    shiftProfile(() => { applied += 1; }, { from, document: context.document, view: context.view });
    return [context.root.dataset.profileShift, context.shifts.length, applied];
  };
  assert.deepEqual(run({ motion: "full" }, null), ["resolve", 1, 0]);
  assert.deepEqual(run({ motion: "reduced" }), ["reduced", 1, 0]);
  assert.deepEqual(run({ motion: "system", reduce: true }), ["reduced", 1, 0]);
  assert.deepEqual(run({ reduce: false }), ["reveal", 1, 0]);
  assert.deepEqual(run({ motion: "static" }), [undefined, 0, 1]);
});

test("a browser without view transitions applies the theme at once", () => {
  const { document, view, root } = page({ motion: "full" });
  delete document.startViewTransition;
  let applied = 0;
  shiftProfile(() => { applied += 1; }, { from: control, document, view });
  assert.equal(applied, 1);
  assert.equal(root.dataset.profileShift, undefined);
});

test("the rules are adopted once, and an interrupted shift does not end the next one", async () => {
  const { root, document, view, shifts } = page({ motion: "full" });
  shiftProfile(() => {}, { from: control, document, view });
  shiftProfile(() => {}, { from: control, document, view });
  assert.deepEqual(document.adoptedStyleSheets.map((sheet) => sheet.text), [PROFILE_SHIFT_CSS]);
  shifts[0].finish();
  await new Promise(setImmediate);
  assert.equal(root.dataset.profileShift, "reveal");
  shifts[1].finish();
  await new Promise(setImmediate);
  assert.equal(root.dataset.profileShift, undefined);
});

test("initTheme reveals by default and a second click before the change lands goes back", () => {
  const { root, document, shifts } = page({ motion: "full" });
  const attributes = new Map();
  let click;
  const button = {
    ...control,
    dataset: {},
    addEventListener: (_, listener) => { click = listener; },
    removeEventListener: () => {},
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, value),
  };
  initTheme(button, { root, document, media: { matches: false }, followSystem: false });
  click();
  assert.equal(button.dataset.state, "dark", "the control changes with the page, not ahead of it");
  click();
  shifts.forEach(({ update }) => update());
  assert.equal(shifts.length, 2);
  assert.equal(root.dataset.theme, "dark");
  assert.equal(button.dataset.state, "dark");
});
