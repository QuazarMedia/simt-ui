import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../src/cards.css", import.meta.url), "utf8");
const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

test("card stylesheet is standalone and publicly exported", () => {
  assert.equal(pkg.exports["./cards.css"], "./src/cards.css");
  assert.doesNotMatch(css, /@import\s+["']\.\/styles\.css["']/);
  assert.match(css, /\.card\s*\{[^}]*position:\s*relative;[^}]*border-radius:\s*var\(--card-radius,/s);
});

test("rim variant owns the configurable masked gradient edge", () => {
  assert.match(css, /\.card--rim::before\s*\{[^}]*inset:\s*0;[^}]*padding:\s*var\(--card-rim-width, 1px\);/s);
  assert.match(css, /\.card--rim::before\s*\{[^}]*var\(--card-rim-angle,[^}]*var\(--card-rim-from,[^}]*var\(--card-rim-to,/s);
  assert.match(css, /\.card--rim::before\s*\{[^}]*mask:\s*linear-gradient\(#000 0 0\) content-box exclude, linear-gradient\(#000 0 0\);[^}]*pointer-events:\s*none;/s);
});

test("accent-top variant owns its full border, centered light and optional glow", () => {
  assert.match(css, /\.card--accent-top\s*\{[^}]*border:\s*var\(--card-border-width, 1px\) solid var\(--card-border,[^}]*background:\s*var\(--card-surface,[^}]*box-shadow:\s*var\(--card-shadow,[^}]*backdrop-filter:\s*var\(--card-backdrop,/s);
  assert.match(css, /\.card--accent-top::before\s*\{[^}]*inset-inline:\s*var\(--card-accent-inset, 18%\);[^}]*var\(--card-accent,/s);
  assert.match(css, /\.card--accent-top::after\s*\{[^}]*var\(--card-glow-size, 220px\)[^}]*var\(--card-glow,/s);
});

test("outline variant is a configurable single-color border without decorative effects", () => {
  const rule = css.match(/\.card--outline\s*\{([^}]*)\}/s)?.[1];
  assert.ok(rule);
  assert.match(rule, /border:\s*var\(--card-border-width, 1px\) solid var\(--card-border,/);
  assert.match(rule, /background:\s*var\(--card-surface,/);
  assert.match(rule, /box-shadow:\s*var\(--card-shadow,/);
  assert.doesNotMatch(rule, /gradient|mask|backdrop-filter/);
});

test("card effects degrade safely for lite and forced-color modes", () => {
  assert.match(css, /:root\[data-perf="lite"\] \.card--accent-top::after\s*\{\s*display:\s*none;/s);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\.card--rim::before,\s*\.card--accent-top::before\s*\{\s*background:\s*CanvasText;/s);
  assert.match(css, /@media \(forced-colors: active\)[\s\S]*\.card--outline:hover\s*\{\s*border-color:\s*CanvasText;[^}]*background:\s*Canvas;/);
});
