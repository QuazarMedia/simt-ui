import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import { unloadedWeights } from './verify.js';
import { cssRules } from './aliveness.js';
import { FAMILIES, SITE_FACES, cdnFont, fileName, pageFamilies, siteFaceFile } from '../src/site/font-families.js';
import { fontCdn, fontTables } from '../src/site/font-cdn.js';

const outputs = generatedOutputs();
const page = outputs.get('font/index.html');
const cdn = fontCdn().outputs;
const families = pageFamilies();
const pair = families.filter((font) => !font.earlier);
const decode = (text) => text.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the latest edition publishes the font page, linked from its navigation only', () => {
  assert(page, 'font/index.html');
  assert.match(page, /<a href="\/font" aria-current="page">Font<\/a>/);
  assert.match(outputs.get('index.html'), /<a href="\/font">Font<\/a>/);
  // The font page is not versioned: an archived edition neither publishes nor links it.
  assert(!outputs.has('v/2.4.0/font/index.html'));
  assert.doesNotMatch(outputs.get('v/2.4.0/index.html'), /href="\/font"/);
});

test('the page links each family’s own stylesheet and preloads the two faces of the pair', () => {
  for (const { id } of FAMILIES) assert.equal(page.split(`<link rel="stylesheet" href="/font/${id}/font.css">`).length - 1, 1, id);
  const preloads = [...page.matchAll(/<link rel="preload" href="([^"]+)" as="font" type="font\/woff2?" crossorigin>/g)].map(([, href]) => href);
  // The preloaded file is the one font.css names, or the browser fetches the face twice.
  assert.deepEqual(preloads, pair.map((font) => font.preload.href));
  for (const href of preloads) assert.match(href, /-Regular\./);
  for (const [i, font] of pair.entries()) assert(cdn.get(`font/${font.id}/font.css`).includes(`url("${preloads[i].split('/').pop()}")`), font.id);
});

test('the page names each family, its version and its weights from its manifest', () => {
  assert.deepEqual(families.map((font) => font.id), FAMILIES.map((record) => record.id));
  for (const { id, name, manifest, faces } of families) {
    assert.deepEqual(manifest.family, [name], id);
    assert(page.includes(`id="family-${id}"`) && page.includes(`<h3>${name}</h3>`), id);
    assert(page.includes(`Version ${manifest.version}.`), id);
    for (const face of faces) assert(page.includes(`aria-label="${name} ${face.subfamily}"`), `${name} ${face.subfamily}`);
  }
});

test('no weight is typed in the page’s markup, script or sheets', () => {
  for (const path of ['src/site/font-page.js', 'src/site/font-specimens.js', 'src/site/font-use.js', 'client/font.js', 'styles/site/font.less', 'styles/site/responsive/font.less', 'styles/sheets/font.less'])
    assert.doesNotMatch(source(path), /weight[\w-]*['"]?\s*[:=,]\s*['"]?[1-9]00\b|'[1-9]00'|\b(Light|Medium|SemiBold)\b/, path);
});

test('every family’s panel is there without script, and the tabs wait for it', () => {
  for (const [panel] of page.matchAll(/<div class="family-panel"[^>]*>/g)) assert.doesNotMatch(panel, /\shidden\b/);
  assert.equal(page.match(/<div class="family-panel"/g).length, FAMILIES.length);
  assert.match(page, /<div class="family-tabs pill-row" role="tablist" aria-label="Family" data-family-tabs hidden>/);
  assert.equal(page.match(/data-tester-controls hidden/g).length, 2);
});

test('every CDN and download link on the page is a file the CDN publishes', () => {
  const links = [...page.matchAll(/href="\/(font\/[^"#]+)"/g)].map(([, path]) => path);
  for (const path of links) assert(cdn.has(path), `${path} is published`);
  for (const { id, manifest } of families) {
    for (const file of [`${id}.zip`, 'OFL.txt']) assert(links.includes(`font/${id}/${file}`), `${id}/${file}`);
    for (const file of manifest.desktop) assert(links.includes(new URL(file.url).pathname.slice(1)), file.url);
    for (const face of manifest.faces) for (const file of face.files) assert(page.includes(file.url), file.url);
  }
  assert(page.includes('download>'), 'files download rather than open');
});

test('the snippets a reader copies link the pair and set headings and body in it', () => {
  const [display, text] = pair;
  const copied = [...page.matchAll(/data-copy="([^"]*)"/g)].map(([, value]) => decode(value));
  assert(copied.includes(pair.map((font) => `<link rel="stylesheet" href="${font.manifest.stylesheet}">`).join('\n')));
  const css = copied.find((value) => value.startsWith('body {'));
  assert(css.startsWith(`body {\n  font-family: "${text.name}", system-ui, sans-serif;\n}`));
  assert(css.includes(`h1,\nh2 {\n  font-family: "${display.name}", system-ui, sans-serif;\n}`));
  // Copy buttons need script, so they render hidden and the module reveals them.
  for (const [button] of page.matchAll(/<button[^>]*data-copy=[^>]*>/g)) assert(button.includes(' hidden'), button);
});

// The part of the page that holds the grid of the families named together.
function characterBlock(fonts) {
  const names = fonts.map((font) => font.name).join(', ');
  const blocks = page.split('data-character-set>').slice(1);
  const found = blocks.filter((block) => block.includes(`${fonts.length > 1 ? 'The same in' : 'In'} ${names}, read from the fonts`));
  assert.equal(found.length, 1, names);
  return found[0];
}

const cellsOf = (html) => [...html.matchAll(/<li data-cp="([0-9A-F]{4,6})">/g)].map(([, cp]) => Number.parseInt(cp, 16));
// The characters of the fonts that have no shape: controls, spaces, the soft hyphen, joiners and direction marks.
const shapeless = (cp) => cp <= 0x20 || cp === 0xa0 || cp === 0xad || (cp >= 0x2000 && cp <= 0x200f) || (cp >= 0x2028 && cp <= 0x202f) || (cp >= 0x2066 && cp <= 0x2069);
const earlier = families.filter((font) => font.earlier);

test('the character set is every character the fonts map, drawn once for the families that share it', () => {
  const [display, text] = pair;
  assert.deepEqual(display.characters, text.characters);
  for (const font of earlier) assert.notDeepEqual(font.characters, display.characters, font.id);
  assert.equal(page.split('data-character-set>').length - 1, 2);
  for (const fonts of [pair, earlier]) {
    const [{ characters, name }] = fonts;
    const block = characterBlock(fonts);
    const cells = cellsOf(block);
    // Every character with a shape has one cell, and only those without are left out.
    assert.deepEqual(cells.toSorted((a, b) => a - b), characters.filter((cp) => !shapeless(cp)).toSorted((a, b) => a - b), name);
    assert(page.includes(`<h3>${characters.length} characters</h3>`), name);
    assert(block.includes(`${cells.length} are drawn here. The other ${characters.length - cells.length} are spaces`), name);
  }
  // The Arabic groups run in their own direction.
  assert.match(page, /<ol class="glyph-grid" aria-label="Arabic letters" lang="ar" dir="rtl">/);
});

test('the pair’s grid groups the arrows, the mathematics, the currencies, the small figures and the keys', () => {
  const block = characterBlock(pair);
  const groups = [
    ['Arrows', '→'],
    ['Mathematics', '±′'],
    ['Currencies', '₺\u20c1'],
    ['Small figures and fractions', '½'],
    ['Shapes and keys', '⌘'],
  ];
  for (const [label, expected] of groups) {
    const cells = cellsOf(new RegExp(`aria-label="${label}">([\\s\\S]*?)</ol>`).exec(block)?.[1] ?? '');
    for (const character of expected) assert(cells.includes(character.codePointAt(0)), `${label}: ${character}`);
  }
});

// The tables of a family's regular face, from its WOFF: a WOFF2 holds glyf and loca transformed.
function regularTables(id) {
  const { alias } = cdnFont(id).regular.files.find(({ format }) => format === 'woff');
  return fontTables(cdn.get(`font/${id}/${fileName(alias)}`));
}

// The names a TrueType "post" table gives its glyphs, in glyph order, and each glyph's box.
function glyphBoxes(id) {
  const tables = regularTables(id);
  const [post, loca, glyf, head] = ['post', 'loca', 'glyf', 'head'].map((tag) => tables.get(tag));
  const count = post.readUInt16BE(32);
  const custom = [];
  for (let at = 34 + count * 2; at < post.length; at += post[at] + 1) custom.push(post.toString('latin1', at + 1, at + 1 + post[at]));
  const long = head.readInt16BE(50) === 1;
  const offset = (gid) => (long ? loca.readUInt32BE(gid * 4) : loca.readUInt16BE(gid * 2) * 2);
  // The first 258 indices are the Macintosh names; of those only single letters are asked for here.
  const gid = (name) => {
    for (let i = 0; i < count; i += 1) {
      const index = post.readUInt16BE(34 + i * 2);
      if (index >= 258 ? custom[index - 258] === name : name.length === 1 && index === name.charCodeAt(0) - 29) return i;
    }
    throw new Error(`${id}: no glyph ${name}`);
  };
  return (name) => ({ yMin: glyf.readInt16BE(offset(gid(name)) + 4), yMax: glyf.readInt16BE(offset(gid(name)) + 8) });
}

test('the heights and the cut of every record are those of its family', () => {
  const records = source('../simt-font/sources/families.py');
  for (const { id, heights, cut } of FAMILIES) {
    const os2 = regularTables(id).get('OS/2');
    const box = glyphBoxes(id);
    assert.equal(heights['x-height'], os2.readInt16BE(86), `${id} x-height`);
    assert.equal(heights.cap, os2.readInt16BE(88), `${id} cap height`);
    assert.equal(heights.baseline, box('H').yMin, `${id} baseline`);
    assert.equal(heights.descender, box('p').yMin, `${id} descender`);
    // An ascender's cut end overshoots its height by a few units.
    assert(Math.abs(box('l').yMax - heights.ascender) <= 8, `${id} ascender ${box('l').yMax}`);
    assert.equal(heights.teeth, box('uni0628.medi').yMax, `${id} Arabic teeth`);
    const drawn = new RegExp(`name="${cdnFont(id).name}"[\\s\\S]*?cut=(\\d+)`).exec(records)?.[1];
    assert.equal(cut, Number(drawn), `${id} cut`);
  }
});

// The site's own pages are set in the pair, from the CDN.
test('every page links the stylesheets of the pair once and preloads its two regular faces', () => {
  const pages = [...outputs].filter(([path, html]) => path.endsWith('.html') && html.includes('src="/assets/'));
  assert(pages.length > 5);
  for (const [path, html] of pages) {
    for (const font of pair) assert.equal(html.split(`<link rel="stylesheet" href="${font.stylesheet}">`).length - 1, 1, `${path} links ${font.id} once`);
    assert.equal(html.includes('href="/font/simt-font/font.css"'), path === 'font/index.html', `${path}: only the Font page loads Simt Font`);
    if (html.includes('class="design-header"'))
      for (const font of pair) assert(html.includes(`<link rel="preload" href="${font.preload.href}" as="font"`), `${path} preloads ${font.id}`);
  }
  for (const face of SITE_FACES) assert(cdn.has(siteFaceFile(face).slice(1)), `${face.id} ${face.weight} is published`);
});

test('each fallback takes the line its font takes', () => {
  const css = source('styles/type.less');
  const rules = [...css.matchAll(/@font-face \{([^}]*)\}/g)].map(([, body]) => Object.fromEntries([...body.matchAll(/([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value])));
  assert.equal(rules.length, SITE_FACES.length);
  for (const { id, weight } of SITE_FACES) {
    const { name, faces } = cdnFont(id);
    const rule = rules.find((candidate) => candidate['font-family'] === `'${name} Fallback'` && (candidate['font-weight'] ?? '400') === weight);
    assert(rule, `${name} ${weight}: fallback face`);
    const tables = fontTables(cdn.get(`font/${id}/${faces.find((face) => face.weight === weight).files[0].url.split('/').pop()}`));
    const [head, hhea] = [tables.get('head'), tables.get('hhea')];
    const share = (units) => (Math.abs(units) / head.readUInt16BE(18)) * 100;
    const scale = Number.parseFloat(rule['size-adjust']) / 100;
    for (const [property, at] of [['ascent-override', 4], ['descent-override', 6], ['line-gap-override', 8]])
      assert(Math.abs(Number.parseFloat(rule[property]) * scale - share(hhea.readInt16BE(at))) < 0.05, `${name} ${weight}: ${property}`);
  }
});

test('a weight the site does not load fails, unless the site answers its selector', () => {
  const asked = '@layer site, modes; @layer site { .a { font: 500 1rem serif; } .b { font-weight: 700 } .c { font-weight: var(--weight) } }';
  assert.deepEqual(unloadedWeights(cssRules(asked)), ['.a', '.b']);
  assert.deepEqual(unloadedWeights(cssRules(`${asked} @layer modes { .a { font-weight: 400 } }`)), ['.b']);
});
