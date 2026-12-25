import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import { fontCdn } from '../src/site/font-cdn.js';
import { simtFont } from '../src/site/font-page.js';

const outputs = generatedOutputs();
const page = outputs.get('font/index.html');
const cdn = fontCdn().outputs;
const { manifest, characters } = simtFont();
const decode = (text) => text.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

test('the latest edition publishes the font page, linked from its navigation only', () => {
  assert(page, 'font/index.html');
  assert.match(page, /<a href="\/font" aria-current="page">Font<\/a>/);
  assert.match(outputs.get('index.html'), /<a href="\/font">Font<\/a>/);
  // The font page is not versioned: an archived edition neither publishes nor links it.
  assert(!outputs.has('v/2.4.0/font/index.html'));
  assert.doesNotMatch(outputs.get('v/2.4.0/index.html'), /href="\/font"/);
});

test('the page loads the font from its own CDN, with the Regular face preloaded', () => {
  assert(page.includes('<link rel="stylesheet" href="/font/simt-font/font.css">'));
  const preload = page.match(/<link rel="preload" href="(\/font\/simt-font\/[^"]+)" as="font" type="font\/woff" crossorigin>/)?.[1];
  assert(preload, 'preload');
  // The preloaded file is the one font.css names, or the browser fetches the face twice.
  assert(cdn.get('font/simt-font/font.css').includes(`url("${preload.split('/').pop()}")`));
});

test('every CDN and download link on the page is a file the CDN publishes', () => {
  const links = [...page.matchAll(/href="\/(font\/[^"#]+)"/g)].map(([, path]) => path);
  assert(links.includes('font/simt-font/simt-font.zip'));
  assert(links.includes('font/simt-font/desktop/SimtFont-Light.ttf'));
  assert(links.includes('font/simt-font/desktop/SimtFont-Regular.ttf'));
  assert(links.includes('font/simt-font/desktop/SimtFont-Medium.ttf'));
  assert(links.includes('font/simt-font/desktop/SimtFont-SemiBold.ttf'));
  assert(links.includes('font/simt-font/desktop/SimtFont-Bold.ttf'));
  assert(links.includes('font/simt-font/OFL.txt'));
  for (const path of links) assert(cdn.has(path), `${path} is published`);
  for (const face of manifest.faces) for (const file of face.files) assert(page.includes(file.url), file.url);
  assert(page.includes(`Download the family`));
  assert(page.includes('download>'), 'files download rather than open');
});

test('the snippets a reader copies name the published stylesheet and family', () => {
  const link = `<link rel="stylesheet" href="${manifest.stylesheet}">`;
  assert(decode(page).includes(link));
  assert(page.includes(`data-copy="${link.replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}"`));
  assert(decode(page).includes('font-family: "Simt Font", system-ui, sans-serif;'));
  // Copy buttons need script, so they render hidden and the module reveals them.
  for (const [button] of page.matchAll(/<button[^>]*data-copy=[^>]*>/g)) assert(button.includes(' hidden'), button);
});

test('the character set is every character the font maps, each drawn once', () => {
  const cells = [...page.matchAll(/<li data-cp="([0-9A-F]{4,6})">/g)].map(([, cp]) => Number.parseInt(cp, 16));
  assert.equal(new Set(cells).size, cells.length);
  assert(cells.every((cp) => characters.includes(cp)));
  const undrawn = characters.filter((cp) => !cells.includes(cp));
  // Only characters with no shape are left out, and the page says how many.
  for (const cp of undrawn) assert(cp <= 0x20 || cp === 0xa0 || (cp >= 0x2000 && cp <= 0x206f), cp.toString(16));
  assert(page.includes(`${characters.length} characters, in five weights.`));
  assert(page.includes(`the other ${undrawn.length} are spaces`));
  // The Arabic groups run in their own direction.
  assert.match(page, /<ol class="glyph-grid" aria-label="Arabic letters" lang="ar" dir="rtl">/);
});

test('the tester, the waterfall and the loupe show every weight the font ships', () => {
  assert.deepEqual(manifest.faces.map((face) => face.weight).sort(), ['300', '400', '500', '600', '700']);
  for (const { subfamily, weight } of manifest.faces) {
    assert.match(page, new RegExp(`<button[^>]*data-weight="${weight}"[^>]*>${subfamily}</button>`));
    assert(page.includes(`<ol class="waterfall-rows" data-weight="${weight}">`), subfamily);
    assert(page.includes(`data-loupe-${subfamily.toLowerCase()}`), subfamily);
  }
});

test('Arabic specimens are set in Simt Font, not in the site’s Arabic face', () => {
  const css = readFileSync(new URL('../dist/styles/font.css', import.meta.url), 'utf8');
  // The core's Arabic setting lives in the modes layer, so the page's answer must too.
  assert.match(css, /@layer modes\s*\{\s*\.font-page :lang\(ar\)\s*\{\s*font-family: var\(--simt\);/);
  assert.match(page, /<main id="main-content" class="font-page" data-font-page>/);
});

// The site's own header and footer wear the font the CDN publishes, so every
// page links the CDN stylesheet once and the chrome names its family.
test('every page sets its header and footer in Simt Font from the CDN', () => {
  const pages = [...outputs].filter(([path]) => path.endsWith('.html'));
  assert(pages.length > 5);
  for (const [path, html] of pages) {
    if (!html.includes('class="design-header"')) continue;
    assert.equal(html.split('<link rel="stylesheet" href="/font/simt-font/font.css">').length - 1, 1, `${path} links the CDN font once`);
  }
  const css = readFileSync(new URL('../dist/styles/site.css', import.meta.url), 'utf8');
  assert.match(css, /\.design-header,\s*\.design-footer\s*\{[^}]*font-family:\s*'Simt Font'/);
});
