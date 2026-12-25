import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chooseAll, clearAll, findOptions, keyIntent, markLabel, sigil, slotOf, stepOption, toggleOption } from "../src/select-model.mjs";
import { initSelect, renderSelect } from "../src/select.mjs";

const options = [
  { label: "Trails", description: "Marked", group: "On foot" },
  { label: "Café huts", group: "Shelter" },
  { label: "Bivouacs", group: "Shelter", disabled: true },
  { label: "مَسار", group: "Water" },
];

test("a query finds labels, descriptions and groups without accents, case or vowel marks", () => {
  assert.deepEqual(findOptions(options), [0, 1, 2, 3]);
  assert.deepEqual(findOptions(options, "CAFE"), [1]);
  assert.deepEqual(findOptions(options, "marked foot"), [0]);
  assert.deepEqual(findOptions(options, "مسار"), [3]);
  assert.deepEqual(findOptions(options, "zz"), []);
  assert.deepEqual(markLabel("Trails", "ail"), ["Tr", "ail", "s"]);
  assert.deepEqual(markLabel("مَسار", "مسار"), ["مَسار", "", ""], "a label whose letters move is not cut");
});

test("choosing keeps the order, the limit and what is disabled", () => {
  assert.deepEqual(toggleOption(options, [1], 0), [1, 0]);
  assert.deepEqual(toggleOption(options, [1, 0], 1), [0]);
  assert.deepEqual(toggleOption(options, [], 2), [], "disabled");
  assert.deepEqual(toggleOption(options, [0], 1, 1), [0], "full");
  assert.deepEqual(toggleOption(options, [0], 0, 1), [], "a full selection can still shrink");
  assert.deepEqual(chooseAll(options, [3], [0, 1, 2, 3]), [3, 0, 1]);
  assert.deepEqual(chooseAll(options, [], [0, 1, 3], 2), [0, 1]);
  assert.deepEqual(clearAll(options, [0, 2]), [2], "a disabled choice stays");
});

test("the active option steps over disabled ones and wraps", () => {
  const all = [0, 1, 2, 3];
  assert.equal(stepOption(options, all, -1, 1), 0);
  assert.equal(stepOption(options, all, -1, -1), 3);
  assert.equal(stepOption(options, all, 1, 1), 3);
  assert.equal(stepOption(options, all, 3, 1), 0);
  assert.equal(stepOption(options, [2], -1, 1), -1);
});

test("keys follow the combobox pattern and leave the rest to the browser", () => {
  const type = (key, state = {}, event = {}) => keyIntent({ key, ...event }, { open: true, search: true, active: 0, chosen: 1, ...state })?.type ?? null;
  assert.equal(type("ArrowDown", { open: false }), "open");
  assert.equal(type("ArrowDown"), "move");
  assert.equal(type("ArrowUp", {}, { altKey: true }), "close");
  assert.equal(type("Enter"), "toggle");
  assert.equal(type("Enter", { open: false }), null, "Enter submits a form while the list is closed");
  assert.equal(type(" "), "toggle");
  assert.equal(type(" ", { query: "ridge" }), null, "a space belongs to a query");
  assert.equal(type("Escape"), "close");
  assert.equal(type("Escape", { open: false }), null, "a closed list leaves Escape to its dialog");
  assert.equal(type("Backspace"), "removeLast");
  assert.equal(type("Backspace", { query: "r" }), null);
  assert.equal(type("ArrowLeft"), "chips");
  assert.equal(type("ArrowLeft", { rtl: true }), null);
  assert.equal(type("ArrowRight", { rtl: true }), "chips");
  assert.equal(type("ArrowLeft", { atStart: false }), null);
  assert.equal(type("r"), null);
  assert.equal(type("r", { search: false }), "typeahead");
  assert.equal(type("Enter", {}, { isComposing: true }), null, "an input method keeps its keys");
  assert.equal(type("a", { search: false }, { metaKey: true }), null);
});

test("the sigil lights one star per option and joins the chosen ones", () => {
  const { stars, shape } = sigil(4, [0, 2]);
  assert.deepEqual(stars.map(({ lit }) => lit), [true, false, true, false]);
  assert.equal(shape, "16,4 16,28");
  assert.equal(sigil(40, [39]).stars.length, 12);
  assert.equal(slotOf(39, 40), 11);
  assert.equal(sigil(0, []).shape, "");
});

test("the markup names every part, escapes content and collapses early choices", () => {
  const html = renderSelect({ id: "p", options: [{ label: '<b>"x"' }, ...options], chosen: [0, 1, 2], visible: 2, labelledby: "l", max: 3, search: true });
  assert.doesNotMatch(html, /<b>/);
  assert.match(html, /role="combobox"[^>]*aria-expanded="false" aria-controls="p-list" aria-labelledby="l"/);
  assert.match(html, /role="listbox" id="p-list" aria-multiselectable="true"/);
  assert.match(html, /aria-label="Show 1 more chosen: &lt;b&gt;&quot;x&quot;">\+1</);
  assert.match(html, /aria-label="Remove Trails"/);
  assert.equal(html.match(/aria-selected="true"/g).length, 3);
  assert.match(html, /id="p-option-4"[^>]*aria-disabled="true"/, "a full selection refuses the rest");
  assert.match(html, /role="group" aria-labelledby="p-group-1"><div class="simt-select__group" id="p-group-1">On foot/);
  assert.doesNotMatch(html, /style=/, "a style-src policy has nothing to allow");
});

test("a multi-select opens from its constellation, which turns with the list; a single one keeps its arrow", () => {
  const many = renderSelect({ id: "p", options, chosen: [0] });
  assert.match(many, /simt-select__toggle"[^>]*>.*simt-select__sigil.*<\/button>/s);
  assert.doesNotMatch(many, /simt-select__chevron/);
  assert.match(renderSelect({ id: "s", multiple: false, options }), /simt-select__chevron/);
  const css = readFileSync(new URL("../src/select.css", import.meta.url), "utf8");
  assert.match(css, /\[data-open\]:not\(\.simt-select--inline\) \.simt-select__sigil \{ rotate: 180deg; \}/);
});

test("a single select reads its one choice, without chips, a count or a limit", () => {
  const html = renderSelect({ id: "s", multiple: false, options, chosen: [1], labelledby: "l" });
  assert.match(html, /class="simt-select simt-select--single"/);
  assert.match(html, /role="combobox"[^>]*value="Café huts"/);
  assert.equal(html.match(/aria-selected="true"/g).length, 1);
  assert.doesNotMatch(html, /aria-multiselectable|simt-select__(?:chips|sigil|foot|count)|-count/);
  assert.match(html, /simt-select__lead" data-hue="1">/, "the choice leads with its own star");
  const empty = renderSelect({ id: "s", multiple: false, options });
  assert.match(empty, /value="" placeholder="Choose one"/);
  assert.match(empty, /simt-select__lead"[^>]* hidden>/);
});

test("a hidden option is a prompt, never a choice", () => {
  const prompted = [{ label: "Choose", hidden: true }, ...options];
  assert.deepEqual(findOptions(prompted), [1, 2, 3, 4]);
  assert.deepEqual(findOptions(prompted, "choose"), []);
});

test("it needs a select and does nothing without one", () => {
  assert.doesNotThrow(() => initSelect(null)());
  assert.throws(() => initSelect({ localName: "input" }, { view: {} }), /needs a <select>/);
});

test("the stylesheet moves only compositor properties and covers each preference", () => {
  const css = readFileSync(new URL("../src/select.css", import.meta.url), "utf8");
  for (const [, value] of css.matchAll(/transition:([^;]+);/g))
    for (const part of value.replace(/\([^()]*(?:\([^()]*\))*[^()]*\)/g, "").split(",")) assert.match(part.trim(), /^(?:opacity|scale|rotate|none)\b/);
  for (const query of ["prefers-reduced-motion: reduce", "forced-colors: active", 'data-perf="lite"', 'data-motion="static"']) assert(css.includes(query), query);
  assert.match(css, /\.simt-select__chip,\s*\.simt-select \.simt-select__more \{[^}]*min-block-size: 44px/);
});
