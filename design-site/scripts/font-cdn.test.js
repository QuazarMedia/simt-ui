import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { brotliCompressSync, inflateRawSync } from 'node:zlib';
import { characterMap, describeFont, fontCdn, loadRegistry } from '../src/site/font-cdn.js';

const root = resolve(import.meta.dirname, '..');

// --- a minimal font writer, so the WOFF2 and variable paths are exercised ----

function nameTable(names) {
  const entries = Object.entries(names).map(([id, text]) => [Number(id), Buffer.from(text, 'utf16le').swap16()]);
  const head = Buffer.alloc(6 + entries.length * 12);
  head.writeUInt16BE(entries.length, 2);
  head.writeUInt16BE(head.length, 4);
  let offset = 0;
  entries.forEach(([id, raw], i) => {
    const at = 6 + i * 12;
    [3, 1, 0x409, id, raw.length, offset].forEach((value, k) => head.writeUInt16BE(value, at + k * 2));
    offset += raw.length;
  });
  return Buffer.concat([head, ...entries.map(([, raw]) => raw)]);
}

function os2Table(weight, italic) {
  const table = Buffer.alloc(96);
  table.writeUInt16BE(weight, 4);
  table.writeUInt16BE(italic ? 0x01 : 0x40, 62);
  return table;
}

function fvarTable(axes) {
  const table = Buffer.alloc(16 + axes.length * 20);
  table.writeUInt16BE(1, 0);
  table.writeUInt16BE(16, 4);
  table.writeUInt16BE(axes.length, 8);
  table.writeUInt16BE(20, 10);
  axes.forEach(([tag, min, def, max], i) => {
    const at = 16 + i * 20;
    table.write(tag, at, 'latin1');
    [min, def, max].forEach((value, k) => table.writeInt32BE(value * 65536, at + 4 + k * 4));
  });
  return table;
}

function sfnt(tables) {
  const tags = Object.keys(tables).sort();
  const header = Buffer.alloc(12 + tags.length * 16);
  header.writeUInt32BE(0x00010000, 0);
  header.writeUInt16BE(tags.length, 4);
  let offset = header.length;
  tags.forEach((tag, i) => {
    const at = 12 + i * 16;
    header.write(tag, at, 'latin1');
    header.writeUInt32BE(offset, at + 8);
    header.writeUInt32BE(tables[tag].length, at + 12);
    offset += tables[tag].length;
  });
  return Buffer.concat([header, ...tags.map((tag) => tables[tag])]);
}

function woff2(tables) {
  const known = { name: 5, 'OS/2': 6 };
  const tags = Object.keys(tables);
  const directory = tags.flatMap((tag) => {
    const flags = known[tag] ?? 63;
    const length = tables[tag].length;
    const base128 = [];
    for (let value = length; ; value = Math.floor(value / 128)) {
      base128.unshift((value & 0x7f) | (base128.length ? 0x80 : 0));
      if (value < 128) break;
    }
    return [flags, ...(flags === 63 ? [...Buffer.from(tag, 'latin1')] : []), ...base128];
  });
  const stream = brotliCompressSync(Buffer.concat(tags.map((tag) => tables[tag])));
  const header = Buffer.alloc(48);
  header.write('wOF2', 0, 'latin1');
  header.writeUInt32BE(0x00010000, 4);
  header.writeUInt16BE(tags.length, 12);
  header.writeUInt32BE(stream.length, 20);
  return Buffer.concat([header, Buffer.from(directory), stream]);
}

const variableTables = {
  name: nameTable({ 0: 'Copyright Test', 1: 'Test Sans', 2: 'Italic', 5: 'Version 3.014; build', 16: 'Test Sans Var' }),
  'OS/2': os2Table(400, true),
  fvar: fvarTable([['wght', 100, 400, 900], ['wdth', 75, 100, 125]]),
};

// --- reading fonts ----------------------------------------------------------

test('a released WOFF names its family, weight, style and version', () => {
  const font = describeFont(readFileSync(resolve(root, '../simt-font/fonts/webfonts/SimtFont-Bold.woff')));
  assert.equal(font.family, 'Simt Font');
  assert.deepEqual(font.weight, [700]);
  assert.equal(font.style, 'normal');
  assert.match(font.version, /^\d+\.\d{3}$/);
});

test('a weight outside Regular and Bold is named by its typographic family and style', () => {
  for (const [style, weight] of [['Light', 300], ['Medium', 500], ['SemiBold', 600]]) {
    const font = describeFont(readFileSync(resolve(root, `../simt-font/fonts/webfonts/SimtFont-${style}.woff`)));
    assert.equal(font.family, 'Simt Font');
    assert.equal(font.subfamily, style);
    assert.deepEqual(font.weight, [weight]);
  }
});

test('variable axes, italics and the typographic family come from the font', () => {
  for (const bytes of [sfnt(variableTables), woff2(variableTables)]) {
    const font = describeFont(bytes);
    assert.equal(font.family, 'Test Sans Var');
    assert.deepEqual(font.weight, [100, 900]);
    assert.deepEqual(font.stretch, [75, 125]);
    assert.equal(font.style, 'italic');
    assert.equal(font.version, '3.014');
  }
});

test('a file that is not a font is refused', () => {
  assert.throws(() => describeFont(Buffer.from('not a font at all')), /not a font file/);
});

test('the character map is read from the font, the same from its TrueType and its WOFF', () => {
  const woff = characterMap(readFileSync(resolve(root, '../simt-font/fonts/webfonts/SimtFont-Regular.woff')));
  const ttf = characterMap(readFileSync(resolve(root, '../simt-font/fonts/ttf/SimtFont-Regular.ttf')));
  assert.deepEqual(woff, ttf);
  for (const char of 'AZaz09سمت٠٩€') assert(woff.includes(char.codePointAt(0)), char);
  // Ascending and without repeats, so a page can draw it in order.
  assert(woff.every((cp, i) => i === 0 || cp > woff[i - 1]));
  assert(!woff.includes(0x4e00));
});

// --- publishing -------------------------------------------------------------

// One package folder, registered by one entry, or by one for each item of a `registryExtra` list.
function fixturePackage(files, registryExtra = {}, desktop = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'font-cdn-'));
  mkdirSync(join(dir, 'pkg/web'), { recursive: true });
  mkdirSync(join(dir, 'pkg/desktop'), { recursive: true });
  for (const [file, bytes] of Object.entries(files)) writeFileSync(join(dir, 'pkg/web', file), bytes);
  for (const [file, bytes] of Object.entries(desktop)) writeFileSync(join(dir, 'pkg/desktop', file), bytes);
  writeFileSync(join(dir, 'pkg/LICENSE.txt'), 'License text\n');
  const registry = join(dir, 'fonts.json');
  const entry = { id: 'test-sans', packageDirectory: 'pkg', webfonts: 'web', license: 'LICENSE.txt' };
  writeFileSync(registry, JSON.stringify({ fonts: [registryExtra].flat().map((extra) => ({ ...entry, ...extra })) }));
  return registry;
}

test('every registered package publishes hashed files, aliases, a stylesheet, a manifest and its license', () => {
  const variable = woff2(variableTables);
  const fallback = sfnt(variableTables);
  const { outputs, headerRules, index } = fontCdn(loadRegistry(fixturePackage({ 'TestVar.woff2': variable, 'TestVar.ttf': fallback })));
  const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const hashed = `font/test-sans/TestVar.${hash(variable).slice(0, 10)}.woff2`;
  assert(outputs.get(hashed).equals(variable));
  assert(outputs.get('font/test-sans/TestVar.woff2').equals(variable));
  assert.equal(outputs.get('font/test-sans/LICENSE.txt').toString(), 'License text\n');
  const css = outputs.get('font/test-sans/font.css');
  assert.match(css, /font-family: "Test Sans Var";/);
  assert.match(css, /font-weight: 100 900;/);
  assert.match(css, /font-stretch: 75% 125%;/);
  assert.match(css, /font-style: italic;/);
  // WOFF2 is offered before the TrueType fallback.
  assert.match(css, /src: url\("TestVar\.[0-9a-f]{10}\.woff2"\) format\("woff2"\),\s+url\("TestVar\.[0-9a-f]{10}\.ttf"\) format\("truetype"\);/);
  const manifest = JSON.parse(outputs.get('font/test-sans/font.json'));
  assert.equal(manifest.version, '3.014');
  assert.equal(manifest.faces[0].files[0].sha256, hash(variable));
  assert.deepEqual(index.map((font) => font.id), ['test-sans']);
  assert.deepEqual(JSON.parse(outputs.get('font/index.json')).fonts, index);
  const rules = new Map(headerRules.map(([path, ...values]) => [path, values]));
  assert(rules.get('/font/*').includes('Access-Control-Allow-Origin: *'));
  assert.deepEqual(rules.get(`/${hashed}`), ['Cache-Control: public, max-age=31536000, immutable']);
  assert.deepEqual(rules.get('/font/test-sans/TestVar.woff2'), ['Cache-Control: public, max-age=86400']);
  // The stylesheet and manifests take the site-wide revalidating .css/.json rule, so none of
  // their own may add a second cache policy; the CORS rule sets none either.
  for (const path of ['/font/test-sans/font.css', '/font/test-sans/font.json', '/font/index.json']) assert(!rules.has(path), path);
  assert(!rules.get('/font/*').some((value) => value.startsWith('Cache-Control')));
});

// The archive's central directory: every entry's name, and its bytes inflated.
function unzip(archive) {
  const end = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const entries = new Map();
  let at = archive.readUInt32LE(end + 16);
  for (let i = 0; i < archive.readUInt16LE(end + 10); i += 1) {
    const name = archive.toString('utf8', at + 46, at + 46 + archive.readUInt16LE(at + 28));
    const local = archive.readUInt32LE(at + 42);
    const start = local + 30 + archive.readUInt16LE(local + 26);
    entries.set(name, inflateRawSync(archive.subarray(start, start + archive.readUInt32LE(at + 20))));
    at += 46 + archive.readUInt16LE(at + 28);
  }
  return entries;
}

test('a package with desktop fonts publishes them and one archive of the whole family', () => {
  const variable = woff2(variableTables);
  const desktop = sfnt(variableTables);
  const registry = fixturePackage({ 'TestVar.woff2': variable }, { desktop: 'desktop' }, { 'TestVar.ttf': desktop });
  const { outputs, headerRules } = fontCdn(loadRegistry(registry));
  assert(outputs.get('font/test-sans/desktop/TestVar.ttf').equals(desktop));
  // The desktop file is a download, not a web face: the stylesheet never names it.
  assert.doesNotMatch(outputs.get('font/test-sans/font.css'), /truetype/);
  const archive = outputs.get('font/test-sans/test-sans.zip');
  const files = unzip(archive);
  assert.deepEqual([...files.keys()], ['test-sans-3.014/desktop/TestVar.ttf', 'test-sans-3.014/web/TestVar.woff2', 'test-sans-3.014/LICENSE.txt']);
  assert(files.get('test-sans-3.014/desktop/TestVar.ttf').equals(desktop));
  assert(files.get('test-sans-3.014/web/TestVar.woff2').equals(variable));
  // The same fonts make the same archive, so its hash only moves with a release.
  assert(fontCdn(loadRegistry(registry)).outputs.get('font/test-sans/test-sans.zip').equals(archive));
  const manifest = JSON.parse(outputs.get('font/test-sans/font.json'));
  assert.deepEqual(manifest.desktop, [{ subfamily: 'Italic', weight: '100 900', format: 'truetype', url: 'https://design.simt.app/font/test-sans/desktop/TestVar.ttf', sha256: createHash('sha256').update(desktop).digest('hex'), bytes: desktop.length }]);
  assert.deepEqual(manifest.archive, { url: 'https://design.simt.app/font/test-sans/test-sans.zip', sha256: createHash('sha256').update(archive).digest('hex'), bytes: archive.length });
  const rules = new Map(headerRules.map(([path, ...values]) => [path, values]));
  assert.deepEqual(rules.get('/font/test-sans/desktop/TestVar.ttf'), ['Cache-Control: public, max-age=86400']);
  assert.deepEqual(rules.get('/font/test-sans/test-sans.zip'), ['Cache-Control: public, max-age=86400']);
});

test('desktop fonts must be the release the web fonts are', () => {
  const older = sfnt({ ...variableTables, name: nameTable({ 1: 'Test Sans', 5: 'Version 3.013' }) });
  const registry = fixturePackage({ 'TestVar.woff2': woff2(variableTables) }, { desktop: 'desktop' }, { 'TestVar.ttf': older });
  assert.throws(() => fontCdn(loadRegistry(registry)), /version 3\.013 differs from the web fonts \(3\.014\)/);
  assert.throws(() => fontCdn(loadRegistry(fixturePackage({ 'TestVar.woff2': woff2(variableTables) }, { desktop: 'desktop' }))), /no desktop fonts/);
  assert.throws(() => loadRegistry(fixturePackage({}, { desktop: '' })), /"desktop" must name a folder/);
});

test('a registry entry must be a slug with a package, a web font folder and a license', () => {
  assert.throws(() => loadRegistry(fixturePackage({}, { id: 'Not A Slug' })), /lowercase slug/);
  assert.throws(() => loadRegistry(fixturePackage({}, { license: '' })), /needs "license"/);
  assert.throws(() => fontCdn(loadRegistry(fixturePackage({}))), /no web fonts/);
});

test('faces of one package must share one version', () => {
  const older = { ...variableTables, name: nameTable({ 1: 'Test Sans', 5: 'Version 3.013' }) };
  const registry = fixturePackage({ 'A.ttf': sfnt(variableTables), 'B.ttf': sfnt(older) });
  assert.throws(() => fontCdn(loadRegistry(registry)), /disagree on the version/);
});

test('two families in one folder publish as two entries, each with only its own files and version', () => {
  const families = [
    { id: 'test-sans', family: 'Test Sans', version: '3.014', stem: 'Alpha' },
    { id: 'test-serif', family: 'Test Serif', version: '1.002', stem: 'Beta' },
  ];
  // The file names say nothing of the family: only the name table does.
  const tables = ({ family, version }) => ({ ...variableTables, name: nameTable({ 1: family, 5: `Version ${version}` }) });
  const web = Object.fromEntries(families.map((font) => [`${font.stem}.woff2`, woff2(tables(font))]));
  const desktop = Object.fromEntries(families.map((font) => [`${font.stem}.ttf`, sfnt(tables(font))]));
  const entries = families.map(({ id, family }) => ({ id, family, desktop: 'desktop' }));
  const { outputs, index } = fontCdn(loadRegistry(fixturePackage(web, entries, desktop)));
  assert.deepEqual(index.map(({ id, family, version }) => [id, family, version]), families.map(({ id, family, version }) => [id, [family], version]));
  for (const { id, family, version, stem } of families) {
    const dir = `font/${id}/`;
    const published = [...outputs.keys()].filter((path) => path.startsWith(dir)).map((path) => path.slice(dir.length).replace(/\.[0-9a-f]{10}\./, '.<hash>.'));
    assert.deepEqual(published.sort(), [`${stem}.<hash>.woff2`, `${stem}.woff2`, 'LICENSE.txt', `desktop/${stem}.ttf`, 'font.css', 'font.json', `${id}.zip`].sort());
    assert.deepEqual([...outputs.get(`${dir}font.css`).matchAll(/font-family: "([^"]+)"/g)].map((match) => match[1]), [family]);
    const manifest = JSON.parse(outputs.get(`${dir}font.json`));
    assert.deepEqual(manifest.faces.map((face) => face.family), [family]);
    assert.equal(manifest.desktop.length, 1);
    assert.deepEqual([...unzip(outputs.get(`${dir}${id}.zip`)).keys()], [`${id}-${version}/desktop/${stem}.ttf`, `${id}-${version}/web/${stem}.woff2`, `${id}-${version}/LICENSE.txt`]);
  }
});

test('an entry must name a family its web and desktop fonts carry', () => {
  const web = { 'TestVar.woff2': woff2(variableTables) };
  const other = sfnt({ ...variableTables, name: nameTable({ 1: 'Test Serif', 5: 'Version 3.014' }) });
  const build = (extra, desktop) => fontCdn(loadRegistry(fixturePackage(web, extra, desktop)));
  assert.throws(() => build({ family: 'Test Serif' }), /test-sans: no web fonts of the family "Test Serif"/);
  // Name ID 16 is the family, so the legacy name ID 1 does not select the face.
  assert.throws(() => build({ family: 'Test Sans' }), /no web fonts of the family "Test Sans"/);
  assert.throws(() => build({ family: 'Test Sans Var', desktop: 'desktop' }, { 'Other.ttf': other }), /test-sans: no desktop fonts of the family "Test Sans Var"/);
  for (const family of ['', 7, ['Test Sans Var']]) assert.throws(() => loadRegistry(fixturePackage(web, { family })), /"family" must name a font family/);
});

test('the site registry publishes three families at their versions, none mixed with another', () => {
  const { outputs, index } = fontCdn();
  const notice = readFileSync(resolve(root, '../simt-font/NOTICE'), 'utf8');
  assert.deepEqual(index.map((font) => [font.id, font.family]), [
    ['simt-font', ['Simt Font']],
    ['simt-display', ['Simt Display']],
    ['simt-text', ['Simt Text']],
  ]);
  for (const { id, family, version, stylesheet } of index) {
    assert.equal(version, new RegExp(`^${family[0]}: font software version (\\d+\\.\\d+)`, 'm').exec(notice)?.[1], `${id} in NOTICE`);
    const stem = family[0].replace(' ', '');
    assert.equal(stylesheet, `https://design.simt.app/font/${id}/font.css`);
    assert.deepEqual([...new Set([...outputs.get(`font/${id}/font.css`).matchAll(/font-family: "([^"]+)"/g)].map((match) => match[1]))], family);
    const manifest = JSON.parse(outputs.get(`font/${id}/font.json`));
    const files = [...manifest.faces.flatMap((face) => face.files.map((file) => file.alias)), ...manifest.desktop.map((file) => file.url)].map((url) => url.split('/').pop());
    assert(files.length && files.every((file) => file.startsWith(`${stem}-`)), `${id}: ${files}`);
    for (const file of ['OFL.txt', 'font.css', 'font.json', `${id}.zip`]) assert(outputs.has(`font/${id}/${file}`), `${id}/${file}`);
    assert([...unzip(outputs.get(`font/${id}/${id}.zip`)).keys()].every((path) => path.endsWith('OFL.txt') || path.includes(`/${stem}-`)), id);
  }
  assert.deepEqual(JSON.parse(outputs.get('font/simt-font/font.json')).faces.map((face) => face.subfamily), ['Light', 'Regular', 'Medium', 'SemiBold', 'Bold']);
});
