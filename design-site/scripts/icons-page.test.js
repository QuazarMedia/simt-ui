import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { build } from 'esbuild';
import { generatedOutputs } from './build.js';
import { drawing, svgFile } from '../client/icon-svg.js';
import { ICONS_JSON, ICONS_ZIP, iconSet } from '../src/site/icon-files.js';
import { iconsPageBody, snippets } from '../src/site/icons-page.js';
import { budgetOf, products } from '../src/site/product.js';
import { GRID, LINE, STATUS, TINT, icons, iconSvg, undrawn } from '../../simt-icons/src/index.js';

const outputs = generatedOutputs();
const page = outputs.get('icons/index.html');
const set = iconSet();
const published = (path) => set.outputs.get(path.slice(1));
const json = JSON.parse(published(ICONS_JSON));
const list = page.match(/<ul class="icons-list"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
const decode = (text) => text.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

function zipEntries(bytes) {
  const entries = new Map();
  let at = 0;
  while (bytes.readUInt32LE(at) === 0x04034b50) {
    const size = bytes.readUInt32LE(at + 18);
    const name = bytes.toString('utf8', at + 30, at + 30 + bytes.readUInt16LE(at + 26));
    const start = at + 30 + bytes.readUInt16LE(at + 26) + bytes.readUInt16LE(at + 28);
    entries.set(name, inflateRawSync(bytes.subarray(start, start + size)).toString());
    at = start + size;
  }
  return entries;
}

test('the tab sits between Font and Lab, and only the latest edition has it', () => {
  assert(page, 'icons/index.html');
  assert.match(page, />Font<\/a><a href="\/icons" aria-current="page">Icons<\/a><a href="\/lab">Lab<\/a>/);
  assert.match(outputs.get('index.html'), />Font<\/a><a href="\/icons">Icons<\/a><a href="\/lab">/);
  for (const edition of products.filter((p) => !p.isLatest)) {
    const dir = edition.basePath.slice(1);
    assert(!outputs.has(`${dir}/icons/index.html`), dir);
    assert.doesNotMatch(outputs.get(`${dir}/index.html`), /href="\/icons"/);
  }
  assert(outputs.get('sitemap.xml').includes('/icons</loc>'));
  assert(outputs.get('_redirects').includes('/icons /icons/index.html 200'));
  assert(outputs.get('llms.txt').includes(set.jsonUrl));
});

test('the list is every icon of the package once, in order, with no grouping', () => {
  const names = [...list.matchAll(/<\/svg>([^<]+)<\/li>/g)].map(([, name]) => name);
  assert.deepEqual(names, icons.map((entry) => entry.name));
  assert.deepEqual(names, names.toSorted());
  assert.equal(list.match(/<li/g).length, icons.length);
  assert.doesNotMatch(list, /<h\d|<ul/);
  // Without script a tile is a drawing and its name, never a button that does nothing.
  assert.doesNotMatch(list, /<button/);
  for (const entry of icons) assert(list.includes(`aria-hidden="true">${drawing(entry.rest)}</svg>${entry.name}</li>`), entry.name);
});

test('a tile is found by what an app calls its icon today', () => {
  const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const { name, aliases } of icons) {
    const item = list.match(new RegExp(`<li([^>]*)><svg[^>]*>(?:(?!</li>).)*</svg>${name}</li>`))[1];
    const keys = [squash(name), ...(item.match(/data-a="([^"]*)"/)?.[1].split(' ') ?? [])];
    for (const alias of aliases) assert(keys.some((key) => key.includes(squash(alias))), `${name}: ${alias}`);
  }
});

test('every published file the page links exists, and any origin may read it', () => {
  const links = [...page.matchAll(/href="(\/icons\/[^"#]+)"/g)].map(([, path]) => path);
  assert.deepEqual([...new Set(links)].sort(), [ICONS_JSON, ICONS_ZIP].sort());
  for (const path of links) assert(published(path), `${path} is published`);
  assert(page.includes(`data-json="${ICONS_JSON}"`));
  const headers = outputs.get('_headers');
  assert(headers.includes('/icons/*\n  Access-Control-Allow-Origin: *'));
  assert(headers.includes(`${ICONS_ZIP}\n  Cache-Control: public, max-age=86400`));
});

test('icons.json is the package, compact', () => {
  assert.equal(published(ICONS_JSON), `${JSON.stringify(json)}\n`);
  assert.deepEqual([json.grid, json.line, json.tint, json.status], [GRID, LINE, TINT, STATUS]);
  assert.deepEqual(
    json.icons,
    icons.map(({ mirror, ...entry }) => ({ ...entry, ...(mirror ? { mirror } : {}) })),
  );
});

test('the zip holds two SVGs per icon, the JSON and the license', () => {
  const entries = zipEntries(published(ICONS_ZIP));
  const folder = `simt-icons-${set.version}`;
  assert.equal(entries.size, icons.length * 2 + 2);
  for (const { name } of icons) {
    assert.equal(entries.get(`${folder}/svg/${name}.svg`), `${iconSvg(name)}\n`);
    assert.equal(entries.get(`${folder}/svg/${name}-selected.svg`), `${iconSvg(name, { selected: true })}\n`);
  }
  assert.equal(entries.get(`${folder}/icons.json`), published(ICONS_JSON));
  assert.match(entries.get(`${folder}/LICENSE`), /Apache License/);
});

test('the SVG the panel copies is the SVG the package writes', () => {
  const variants = { rest: {}, selected: { selected: true }, status: { status: 'currentColor' } };
  for (const { name } of icons) {
    const entry = json.icons.find((item) => item.name === name);
    for (const [state, options] of Object.entries(variants)) assert.equal(svgFile(json, entry, state), iconSvg(name, options), `${name} ${state}`);
  }
});

test('what needs script is hidden without it', () => {
  assert.match(page, /<div class="icons-toolbar" data-icons-toolbar hidden>/);
  assert.match(page, /<div class="simt-empty" data-icons-empty hidden>/);
  assert.match(page, /<dialog [^>]*data-icons-panel[^>]*>/);
  assert.doesNotMatch(page, /<dialog [^>]*\sopen[\s>]/);
  const copies = [...page.matchAll(/<button[^>]*data-copy=[^>]*>/g)];
  assert.equal(copies.length, snippets().length);
  for (const [button] of copies) assert(button.includes(' hidden'), button);
});

test('the snippets take an icon from each library as it is released', async () => {
  const [compose, react, plain, android] = snippets().map(([, , code]) => code);
  for (const code of [compose, react, plain, android]) assert(decode(page).includes(code));
  const repository = (path) => new URL(`../../${path}`, import.meta.url);
  const version = readFileSync(repository('gradle.properties'), 'utf8').match(/^VERSION_NAME=(.*)$/m)[1];
  assert(compose.includes(`app.simt:app-icons:${version}`));
  assert(react.includes(`@simt-dev/web-ui@${JSON.parse(readFileSync(repository('web-ui/package.json'))).version}`));
  const generated = (file) => readFileSync(repository(`app-icons/src/commonMain/kotlin/app/simt/ui/icons/generated/${file}.kt`), 'utf8');
  for (const [, selected, name] of compose.matchAll(/SimtIcons\.(Selected\.)?(\w+)/g)) {
    assert(generated(selected ? 'SimtSelectedIcons' : 'SimtIcons').includes(`val ${name}: ImageVector`), name);
  }
  for (const [, name] of android.matchAll(/(?:@drawable\/|R\.drawable\.)(\w+)/g)) {
    assert(existsSync(repository(`app-icons/src/androidMain/res/drawable/${name}.xml`)), name);
  }
  // Every import of the web examples resolves in the package as published.
  for (const contents of [react, plain]) {
    await build({
      stdin: { contents, resolveDir: fileURLToPath(repository('web-ui')), loader: 'jsx' },
      bundle: true,
      write: false,
      logLevel: 'silent',
      jsx: 'automatic',
      loader: { '.css': 'empty' },
      nodePaths: [fileURLToPath(new URL('../node_modules', import.meta.url))],
    });
  }
});

test('the page stays inside the HTML budget with the whole set drawn', () => {
  const body = iconsPageBody(set);
  const tiles = body.match(/<ul class="icons-list"[^>]*>([\s\S]*?)<\/ul>/)[1];
  // The names still to be drawn are counted at the average of those that are.
  const names = icons.length + undrawn.length;
  const full = Buffer.byteLength(page) + (Buffer.byteLength(tiles) / icons.length) * (names - icons.length);
  assert(full <= budgetOf('htmlBytesPerRoute'), `${Math.round(full)} B with ${names} icons`);
});
