import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
const scrollToTopCss = await readFile(new URL("../src/scroll-to-top.css", import.meta.url), "utf8");

test("marquee section owns a full-width viewport and a static list fallback", () => {
  assert.match(css, /\.marquee\s*\{[^}]*width:\s*100%;/s);
  assert.match(css, /\.marquee__viewport\s*\{[^}]*width:\s*100%;[^}]*overflow:\s*clip;/s);
  assert.match(css, /\.marquee__track\s*\{[^}]*margin:\s*0;[^}]*list-style:\s*none;/s);
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\) \.marquee__rail\s*\{[^}]*animation:\s*simt-marquee/s);
  // The pause must match the running rule's specificity, or the animation shorthand undoes it.
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\) \.marquee__viewport:hover \.marquee__rail\s*\{\s*animation-play-state:\s*paused;/);
});

test("finale section owns the colored corona and skips animation in lite mode", () => {
  assert.match(css, /\.finale\s*\{[^}]*width:\s*100%;/s);
  assert.match(css, /\.finale::before\s*\{[^}]*var\(--ember,[^}]*var\(--violet,/s);
  assert.match(css, /\.finale__corona span\s*\{[^}]*width:\s*min\(92vw, 920px\);/s);
  assert.equal(css.match(/\.finale__corona span:nth-child\([1-4]\)/g)?.length, 4);
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\) \.finale__corona span\s*\{[^}]*animation:\s*simt-finale-corona/s);
  assert.match(css, /@keyframes simt-finale-corona\s*\{[^}]*\}\s*25%\s*\{[^}]*opacity:\s*0\.8;/s);
});

test("FAQ section owns a responsive sticky heading and native card rows", () => {
  assert.match(css, /\.faq__grid\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1\.6fr\);/s);
  assert.match(css, /\.faq__heading\s*\{[^}]*position:\s*sticky;[^}]*var\(--header-height, 68px\)/s);
  assert.match(css, /@media \(width < 960px\)\s*\{\s*\.faq__grid\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\);[^}]*\}\s*\.faq__heading\s*\{[^}]*position:\s*static;/s);
  assert.match(css, /\.faq-item\s*\{[^}]*border-radius:\s*var\(--radius-lg, 20px\);[^}]*background:\s*var\(--surface-subtle,/s);
  assert.match(css, /\.faq-item\[open\]\s*\{[^}]*border-color:\s*var\(--outline-strong,[^}]*background:\s*var\(--surface,/s);
  assert.match(css, /\.faq-item > summary::-webkit-details-marker\s*\{\s*display:\s*none;/s);
  assert.match(css, /\.faq-item__a\s*\{[^}]*padding:\s*0 var\(--space-6, 24px\) var\(--space-6, 24px\);/s);
});

test("a full-width halo button's ring stays inside a phone's 16px gutter", () => {
  const grow = Number(css.match(/@media \(width < 480px\) \{ \.button--halo \{ --halo-x: ([\d.]+)/)[1]);
  assert.match(css, /scale\(var\(--halo-x, 1\.18\), 1\.6\)/);
  assert(((390 - 32) * (grow - 1)) / 2 < 16);
});

test("every control keeps the 44px target, compact ones included", () => {
  for (const selector of ["\\.button", "\\.button--small", "\\.site-nav a", "\\.locale-switch__select", "\\.locale-switch__links a"])
    assert.match(css, new RegExp(`\\n${selector}\\s*\\{[^}]*min-height:\\s*var\\(--target-min, 44px\\);`), selector);
  assert.match(css, /\n\.icon-button\s*\{[^}]*width:\s*var\(--target-min, 44px\);\s*height:\s*var\(--target-min, 44px\);/);
  assert.doesNotMatch(css, /(?:min-)?height:\s*40px/);
});

test("the primary button is a dawn by default and yields to the page's action gradient", () => {
  assert.match(css, /\.button--primary\s*\{[^}]*background-image:\s*var\(--gradient-action,\s*radial-gradient\([^}]*linear-gradient\(90deg, var\(--action-primary-to, #ff7e8a\)/);
});

test("icon buttons show focus, selection and disabled without relying on hover", () => {
  assert.match(css, /\.icon-button:focus-visible\s*\{[^}]*outline:\s*2px solid/);
  assert.match(css, /\.icon-button\[aria-pressed="true"\]:not\(\[data-theme-toggle\], \[data-motion-toggle\]\) > svg:not\(\[stroke\]\)\s*\{\s*fill:\s*currentColor;/);
  assert.match(css, /\.icon-button:disabled\s*\{[^}]*cursor:\s*not-allowed;/);
});

test("header owns the fixed glass shell, shared navigation and native locale control", () => {
  assert.match(css, /\.site-header\s*\{[^}]*position:\s*fixed;[^}]*height:\s*var\(--header-height, 68px\);/s);
  assert.match(css, /\.site-header\.is-scrolled\s*\{[^}]*background:\s*var\(--surface-glass, var\(--glass,[^}]*backdrop-filter:\s*blur/s);
  assert.match(css, /:root\[data-perf="lite"\] \.site-header\.is-scrolled\s*\{[^}]*backdrop-filter:\s*none;/s);
  assert.match(css, /\.site-nav\s*\{[^}]*margin-inline:\s*auto;/s);
  assert.match(css, /\.site-nav a\[aria-current="true"\]\s*\{[^}]*box-shadow:\s*inset/s);
  assert.match(css, /\.locale-switch__select\s*\{[^}]*min-height:\s*var\(--target-min, 44px\);[^}]*border-radius:\s*var\(--radius-pill, 999px\);/s);
  assert.match(css, /@media \(width < 1000px\)\s*\{\s*\.site-nav\s*\{\s*display:\s*none;/s);
});

test("header preserves no-JavaScript locale links and gates decorative brand motion", () => {
  assert.match(css, /:root:not\(\.js\) \.locale-switch__select\s*\{\s*display:\s*none;/s);
  assert.match(css, /:root:not\(\.js\) \.locale-switch__links\s*\{\s*display:\s*flex;/s);
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\) \.brand:hover \.brand__mark\s*\{\s*transform:\s*rotate\(45deg\);/s);
  assert.match(css, /@media \(width < 360px\)\s*\{\s*\.site-header \[data-motion-toggle\]\s*\{\s*display:\s*none;/s);
});

test("FAQ disclosure and icon motion require full motion outside lite mode", () => {
  const gate = /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\)/;
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\)\s*\{\s*interpolate-size:\s*allow-keywords;/s);
  assert.match(css, new RegExp(`${gate.source} \\.faq-item::details-content\\s*\\{[^}]*height:\\s*0;[^}]*transition:\\s*height var\\(--medium, 300ms\\)[^}]*content-visibility var\\(--medium, 300ms\\) allow-discrete;`, "s"));
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\) \.faq-item\[open\]::details-content\s*\{\s*height:\s*auto;/s);
  assert.match(css, /:root\[data-motion="full"\]:not\(\[data-perf="lite"\]\) \.faq-item__icon\s*\{[^}]*transition:\s*rotate var\(--medium, 300ms\)/s);
  assert.match(css, /\.faq-item\[open\] > summary \.faq-item__icon\s*\{[^}]*rotate:\s*45deg;[^}]*background:\s*var\(--ember,/s);
});

test("standalone scroll-to-top stylesheet owns the control contract", () => {
  assert.doesNotMatch(css, /@import\s+["']\.\/scroll-to-top\.css["']/);
  assert.match(scrollToTopCss, /\.scroll-to-top\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*90;/s);
  assert.match(scrollToTopCss, /\.scroll-to-top\s*\{[^}]*inline-size:\s*max\(48px, var\(--target-min, 44px\)\);/s);
  assert.match(scrollToTopCss, /\.scroll-to-top--start\s*\{[^}]*inset-inline-end:\s*auto;[^}]*inset-inline-start:/s);
  assert.match(scrollToTopCss, /\[dir="rtl"\] \.scroll-to-top\s*\{[^}]*inset-inline-end:\s*max\(24px, env\(safe-area-inset-left\)\);/s);
  assert.match(scrollToTopCss, /\[dir="rtl"\] \.scroll-to-top--start\s*\{[^}]*inset-inline-start:\s*max\(24px, env\(safe-area-inset-right\)\);/s);
  assert.match(scrollToTopCss, /\.scroll-to-top\[hidden\]\s*\{\s*opacity:\s*0;[^}]*scale:[^}]*visibility:\s*hidden;/s);
  assert.match(scrollToTopCss, /\.scroll-to-top\s*\{[^}]*transition:[^}]*opacity[^}]*scale[^}]*visibility/s);
  assert.match(scrollToTopCss, /\.scroll-to-top:focus-visible\s*\{[^}]*outline:/s);
  assert.match(scrollToTopCss, /@media \(forced-colors: active\)/);
  assert.match(scrollToTopCss, /@media print\s*\{\s*\.scroll-to-top\s*\{\s*display:\s*none !important;/s);
});

test("styles.css makes the shared footer responsive without losing navigation targets", () => {
  assert.match(css, /\.site-footer__top\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1\.5fr\) minmax\(0, 3fr\);/s);
  assert.match(css, /\.site-footer__nav\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\);/s);
  assert.match(css, /\.site-footer__nav a\s*\{[^}]*min-height:\s*var\(--target-min, 44px\);/s);
  assert.match(css, /\.site-footer__language a\s*\{[^}]*min-height:\s*var\(--target-min, 44px\);[^}]*text-decoration:\s*underline;/s);
  assert.match(css, /\.site-footer__language\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;[^}]*align-items:\s*center;[^}]*gap:\s*var\(--space-2, 8px\);/s);
  assert.match(css, /\.site-footer__language a:focus-visible\s*\{\s*outline-offset:\s*2px;/s);
  assert.match(css, /\.site-footer--stacked-brand \.brand__product\s*\{/);
  assert.match(css, /@media \(width < 820px\)\s*\{\s*\.site-footer__top\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\);/s);
  assert.match(css, /@media \(width < 600px\)\s*\{\s*\.site-footer__nav\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/s);
  assert.match(css, /@media \(width < 360px\)\s*\{\s*\.site-footer__nav\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\);/s);
});
