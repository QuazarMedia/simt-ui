import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { bearingKey, headingAt, renderBearing, turnTo, wrap } from "../src/components/bearing.mjs";
import { tabTarget } from "../src/components/components.mjs";
import { isBackdrop, toastTime } from "../src/components/overlays.mjs";
import { renderTicker, setProgress } from "../src/components/readings.mjs";

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const sheets = readdirSync(new URL("../src/components/", import.meta.url)).filter((file) => file.endsWith(".css"));

test("components.css brings every component sheet, layers first and preferences last", () => {
  const imported = [...source("components.css").matchAll(/@import '\.\/components\/([\w-]+\.css)'/g)].map(([, name]) => name);
  assert.deepEqual([...imported].sort(), [...sheets].sort());
  assert.equal(imported[0], "layers.css");
  assert.equal(imported.at(-1), "preferences.css");
  const { exports } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const targets = Object.values(exports).flatMap((target) => (typeof target === "string" ? [target] : Object.values(target)));
  for (const target of targets) if (!target.includes("*")) assert(existsSync(new URL(`../${target}`, import.meta.url)), target);
});

// Sites copy a sheet in as text, where an import would name a file that is not there.
test("no exported stylesheet but components.css imports another", () => {
  const { exports } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const exported = Object.values(exports)
    .filter((target) => typeof target === "string" && target.endsWith(".css"))
    .flatMap((target) => (target.includes("*") ? sheets.map((sheet) => target.replace("*.css", sheet)) : [target]));
  assert(exported.includes("./src/styles.css"));
  for (const target of exported.filter((path) => path !== "./src/components.css"))
    assert.doesNotMatch(readFileSync(new URL(`../${target}`, import.meta.url), "utf8"), /@import\s/, target);
});

test("a page can import one component's sheet, with layers.css as its only shared rules", () => {
  const keyframes = (css) => [...css.matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name);
  const shared = keyframes(source("components/layers.css"));
  for (const sheet of sheets) {
    assert.equal(import.meta.resolve(`@simt-dev/web-ui/components/${sheet}`), new URL(`../src/components/${sheet}`, import.meta.url).href);
    const css = source(`components/${sheet}`);
    assert.doesNotMatch(css, /@import/, `${sheet} inlines into any preprocessor`);
    const own = [...shared, ...keyframes(css)];
    for (const [, name] of css.matchAll(/animation:\s*(simt-[\w-]+)/g)) assert(own.includes(name), `${sheet}: ${name}`);
  }
  for (const [sheet, name] of [["palette", "dialog.simt-palette"], ["dialog", "dialog:is(.simt-dialog, .simt-sheet)"]])
    assert(source(`components/${sheet}.css`).includes(`${name}:not([open]) {\n  display: none;`), `${sheet}: a closed dialog stays hidden`);
});

test("the README lists every component sheet", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  for (const sheet of sheets) assert(readme.includes(`\`${sheet}\``), sheet);
});

test("states move only compositor properties, apart from a disclosure's height", () => {
  for (const sheet of sheets) {
    const css = source(`components/${sheet}`).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, value] of css.matchAll(/[\s;{]transition:([^;]+);/g))
      for (const part of value.replace(/\([^()]*(?:\([^()]*\))*[^()]*\)/g, "").split(","))
        assert.match(part.trim(), /^(?:opacity|scale|translate|rotate|transform|none|block-size|content-visibility)\b/, sheet);
  }
});

test("every variable a component reads has a default in tokens.css or belongs to the component", () => {
  const defaults = new Set([...source("tokens.css").matchAll(/(--[\w-]+)\s*:/g)].map(([, name]) => name));
  const own = new Set(["--cosmos-focus", "--font-display", "--font-body"]);
  for (const sheet of sheets) {
    const css = source(`components/${sheet}`);
    const declared = new Set([...sheets.flatMap((name) => [...source(`components/${name}`).matchAll(/(--[\w-]+)\s*:/g)].map(([, name]) => name))]);
    for (const [, name, fallback] of css.matchAll(/var\((--[\w-]+)(,)?/g))
      assert(defaults.has(name) || declared.has(name) || fallback || own.has(name), `${sheet}: ${name}`);
  }
  assert.match(source("tokens.css"), /^:where\(:root\) \{/m, "a site's own value always wins");
});

test("motion preferences reach every component", () => {
  const css = source("components/preferences.css");
  for (const query of ["data-motion='reduced'", "data-motion='static'", "prefers-reduced-motion: reduce", "forced-colors: active"]) assert(css.includes(query), query);
  assert(source("components/action.css").includes("[data-perf='lite']"));
});

test("a heading wraps, turns the short way and follows the pointer", () => {
  assert.equal(wrap(-1), 359);
  assert.equal(wrap(360), 0);
  assert.equal(turnTo(350, 10), 20);
  assert.equal(turnTo(10, 350), -20);
  assert.deepEqual([[0, -10], [10, 0], [0, 10], [-10, 0]].map(([x, y]) => headingAt(x, y)), [0, 90, 180, 270]);
  assert.equal(bearingKey("ArrowLeft", 0), 359);
  assert.equal(bearingKey("PageUp", 355), 5);
  assert.equal(bearingKey("Home", 90), 0);
  assert.equal(bearingKey("Tab", 90), null);
});

test("the dial says its reading, and which way to turn, in words", () => {
  assert.match(renderBearing({ heading: 42, target: 78 }), /<b>042°<\/b><span>36° right to target</);
  assert.match(renderBearing({ heading: 78, target: 78 }), /On target/);
  assert.match(renderBearing({ heading: 5, target: 355 }), /10° left to target/);
  assert.match(renderBearing({ heading: 5 }), />Heading</);
  assert.doesNotMatch(renderBearing({ messages: { points: ["<i>", "E", "S", "W"] } }), /<i>/);
});

test("tabs move in reading order and wrap", () => {
  assert.equal(tabTarget("ArrowRight", 2, 3), 0);
  assert.equal(tabTarget("ArrowRight", 0, 3, true), 2);
  assert.equal(tabTarget("End", 0, 3), 2);
  assert.equal(tabTarget("Enter", 0, 3), null);
});

test("a toast leaves by itself only when nothing is owed", () => {
  assert.equal(toastTime({ tone: "error" }), 0);
  assert.equal(toastTime({ tone: "pending" }), 0);
  assert(toastTime({ action: {} }) > toastTime({}));
  assert.equal(toastTime({ tone: "error", duration: 3000 }), 3000);
});

test("only a press outside a dialog's box is its backdrop", () => {
  const dialog = { localName: "dialog", getBoundingClientRect: () => ({ left: 10, right: 90, top: 10, bottom: 90 }) };
  assert.equal(isBackdrop({ target: dialog, clientX: 5, clientY: 50 }), true);
  assert.equal(isBackdrop({ target: dialog, clientX: 20, clientY: 20 }), false, "its padding");
  assert.equal(isBackdrop({ target: { localName: "p" }, clientX: 0, clientY: 0 }), false);
});

test("readings speak their value and keep it in range", () => {
  const html = renderTicker({ value: "2,418", unit: "m", text: "2418 metres" });
  assert.match(html, /role="status">2418 metres</);
  assert.deepEqual([...html.matchAll(/data-digit="(\d)"/g)].map(([, digit]) => digit), ["2", "4", "1", "8"]);
  const attributes = {};
  const bar = { setAttribute: (name, value) => { attributes[name] = value; } };
  const styles = {};
  setProgress({ style: { setProperty: (name, value) => { styles[name] = value; } }, matches: () => false, querySelector: (name) => (name.includes("progressbar") ? bar : null) }, 1.4, "Arrived");
  assert.equal(styles["--progress"], 1);
  assert.deepEqual(attributes, { "aria-valuenow": 100, "aria-valuetext": "Arrived" });
});

test("an action's busy ring shows only while it is pending, inside a notice too", () => {
  const css = sheets.filter((sheet) => sheet !== "action.css").map((sheet) => source(`components/${sheet}`)).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector] of css.matchAll(/([^{}]*\.simt-orbit)\s*\{[^}]*display/g))
    for (const part of selector.split(",")) if (part.trim() !== ".simt-orbit") assert.match(part, /\.simt-(?:note-icon|palette-note|spine-note|field\[data-state='pending'\]) /, part.trim());
});

test("a moving part never widens the page, and a number keeps its order right to left", () => {
  for (const [sheet, part] of [["bearing", "simt-bearing"], ["ribbon", "simt-ribbon-track"]]) assert.match(source(`components/${sheet}.css`), new RegExp(`\\n\\.${part} \\{[^}]*overflow: clip;`), part);
  assert.match(source("components/ticker.css"), /\.simt-digits \{[^}]*direction: ltr;/);
});
