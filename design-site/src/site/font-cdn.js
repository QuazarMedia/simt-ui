import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync, inflateSync } from 'node:zlib';
import { canonicalUrl } from './authority.js';
import { zipArchive } from './zip.js';

/**
 * The font CDN: every font package named in fonts.json is published under
 * /font/<id>/ so any site can load it by URL instead of committing the files.
 *
 *   /font/index.json                    every published font
 *   /font/<id>/font.css                 @font-face rules for every face
 *   /font/<id>/font.json                family, version, faces and URLs
 *   /font/<id>/<stem>.<hash>.<ext>      the font file, content-addressed, immutable
 *   /font/<id>/<stem>.<ext>             the same file under its own name
 *   /font/<id>/<license>                the license the package ships
 *   /font/<id>/desktop/<file>           the files to install on a computer, when the package has them
 *   /font/<id>/<id>.zip                 the whole family to download: desktop, web and license
 *
 * Nothing about a font is configured here: family, weight, style, axes and
 * version are read from the font's own name, OS/2 and fvar tables, so adding a
 * package is one registry entry and a release of it reaches the CDN on the
 * next site build.
 *
 * One package folder may hold several families: an entry with "family" publishes
 * only the fonts whose own name table gives that family, so each family is one
 * entry with its own files and version.
 */

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const FONT_BASE = '/font';
const FORMATS = { '.woff2': 'woff2', '.woff': 'woff', '.otf': 'opentype', '.ttf': 'truetype' };
const ORDER = Object.keys(FORMATS);
const WEB_FORMATS = new Set(ORDER);
const DESKTOP_FORMATS = new Set(['.otf', '.ttf']);
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// font.css and the JSON manifests take the site's /*.css and /*.json rule, revalidated on
// every request: they name the hashed files, so a release is visible at once and costs one 304.
const LICENSE_CACHE = 'Cache-Control: public, max-age=3600, must-revalidate';
export const ALIAS_CACHE = 'Cache-Control: public, max-age=86400';
const IMMUTABLE_CACHE = 'Cache-Control: public, max-age=31536000, immutable';

/** The _headers rule that lets any origin load the files published under `base`. */
export const crossOriginRule = (base) => [`${base}/*`, 'Access-Control-Allow-Origin: *', 'Cross-Origin-Resource-Policy: cross-origin', 'Timing-Allow-Origin: *'];

export function loadRegistry(path = resolve(siteRoot, 'fonts.json')) {
  const { fonts } = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(fonts)) throw new Error(`${path}: "fonts" must be a list`);
  const seen = new Set();
  return fonts.map((entry) => {
    if (!ID.test(entry.id ?? '')) throw new Error(`${path}: font id ${JSON.stringify(entry.id)} must be a lowercase slug`);
    if (seen.has(entry.id)) throw new Error(`${path}: font id ${entry.id} is listed twice`);
    seen.add(entry.id);
    for (const key of ['packageDirectory', 'webfonts', 'license'])
      if (typeof entry[key] !== 'string' || !entry[key]) throw new Error(`${path}: ${entry.id} needs "${key}"`);
    if (entry.desktop !== undefined && (typeof entry.desktop !== 'string' || !entry.desktop))
      throw new Error(`${path}: ${entry.id} "desktop" must name a folder`);
    if (entry.family !== undefined && (typeof entry.family !== 'string' || !entry.family))
      throw new Error(`${path}: ${entry.id} "family" must name a font family`);
    const packageRoot = resolve(dirname(path), entry.packageDirectory);
    return {
      ...entry,
      packageRoot,
      webfontRoot: resolve(packageRoot, entry.webfonts),
      desktopRoot: entry.desktop ? resolve(packageRoot, entry.desktop) : null,
      licensePath: resolve(packageRoot, entry.license),
    };
  });
}

// --- reading the font tables -------------------------------------------------

function sfntTables(bytes) {
  const tables = new Map();
  const count = bytes.readUInt16BE(4);
  for (let i = 0; i < count; i += 1) {
    const at = 12 + i * 16;
    const offset = bytes.readUInt32BE(at + 8);
    tables.set(bytes.toString('latin1', at, at + 4), bytes.subarray(offset, offset + bytes.readUInt32BE(at + 12)));
  }
  return tables;
}

function woffTables(bytes) {
  const tables = new Map();
  const count = bytes.readUInt16BE(12);
  for (let i = 0; i < count; i += 1) {
    const at = 44 + i * 20;
    const offset = bytes.readUInt32BE(at + 4);
    const compressed = bytes.readUInt32BE(at + 8);
    const original = bytes.readUInt32BE(at + 12);
    const data = bytes.subarray(offset, offset + compressed);
    tables.set(bytes.toString('latin1', at, at + 4), compressed < original ? inflateSync(data) : data);
  }
  return tables;
}

// WOFF2 keeps one Brotli stream after a variable-length directory. Only glyf,
// loca and hmtx are ever transformed, and the tables read here never are.
const WOFF2_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

function woff2Tables(bytes) {
  const count = bytes.readUInt16BE(12);
  const compressedLength = bytes.readUInt32BE(20);
  let at = 48;
  const base128 = () => {
    let value = 0;
    for (let i = 0; i < 5; i += 1) {
      const byte = bytes[at];
      at += 1;
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error('WOFF2: malformed UIntBase128');
  };
  const directory = [];
  for (let i = 0; i < count; i += 1) {
    const flags = bytes[at];
    at += 1;
    let tag = WOFF2_TAGS[flags & 0x3f];
    if ((flags & 0x3f) === 63) {
      tag = bytes.toString('latin1', at, at + 4);
      at += 4;
    }
    const version = flags >> 6;
    let length = base128();
    const nullTransform = tag === 'glyf' || tag === 'loca' ? version === 3 : version === 0;
    if (!nullTransform) length = base128();
    directory.push([tag, length]);
  }
  const stream = brotliDecompressSync(bytes.subarray(at, at + compressedLength));
  const tables = new Map();
  let offset = 0;
  for (const [tag, length] of directory) {
    tables.set(tag, stream.subarray(offset, offset + length));
    offset += length;
  }
  return tables;
}

export function fontTables(bytes) {
  const signature = bytes.toString('latin1', 0, 4);
  if (signature === 'wOFF') return woffTables(bytes);
  if (signature === 'wOF2') return woff2Tables(bytes);
  if (signature === 'OTTO' || bytes.readUInt32BE(0) === 0x00010000 || signature === 'true') return sfntTables(bytes);
  throw new Error(`not a font file (signature ${JSON.stringify(signature)})`);
}

function nameRecords(name) {
  const records = new Map();
  const count = name.readUInt16BE(2);
  const strings = name.readUInt16BE(4);
  for (let i = 0; i < count; i += 1) {
    const at = 6 + i * 12;
    const [platform, encoding, language, id, length, offset] = [0, 2, 4, 6, 8, 10].map((k) => name.readUInt16BE(at + k));
    const raw = name.subarray(strings + offset, strings + offset + length);
    // Windows Unicode English first, then any Unicode record, then Mac Roman.
    const rank = platform === 3 && (language & 0x3ff) === 0x09 ? 0 : platform === 3 || platform === 0 ? 1 : platform === 1 && encoding === 0 ? 2 : 9;
    if (rank === 9 || (records.has(id) && records.get(id).rank <= rank)) continue;
    const text = platform === 1 ? raw.toString('latin1') : Buffer.from(raw).swap16().toString('utf16le');
    records.set(id, { rank, text });
  }
  return (id) => records.get(id)?.text;
}

function fixed(table, at) {
  return table.readInt32BE(at) / 65536;
}

/** Family, style, weight, axes and version, read from the font itself. */
export function describeFont(bytes) {
  const tables = fontTables(bytes);
  for (const tag of ['name', 'OS/2']) if (!tables.has(tag)) throw new Error(`font has no ${tag} table`);
  const name = nameRecords(tables.get('name'));
  const os2 = tables.get('OS/2');
  const axes = {};
  const fvar = tables.get('fvar');
  if (fvar) {
    const offset = fvar.readUInt16BE(4);
    const size = fvar.readUInt16BE(10);
    for (let i = 0; i < fvar.readUInt16BE(8); i += 1) {
      const at = offset + i * size;
      axes[fvar.toString('latin1', at, at + 4)] = [fixed(fvar, at + 4), fixed(fvar, at + 12)];
    }
  }
  const family = name(16) ?? name(1);
  const version = /(\d+\.\d+)/.exec(name(5) ?? '')?.[1];
  if (!family) throw new Error('font names no family');
  if (!version) throw new Error(`${family}: name ID 5 carries no version number`);
  const italic = Boolean(os2.readUInt16BE(62) & 0x01) || (axes.ital?.[1] ?? 0) > 0;
  return {
    family,
    subfamily: name(17) ?? name(2) ?? 'Regular',
    version,
    copyright: name(0) ?? '',
    weight: axes.wght ? axes.wght.map(Math.round) : [os2.readUInt16BE(4)],
    stretch: axes.wdth ? axes.wdth : null,
    style: italic ? 'italic' : 'normal',
  };
}

/** Every code point the font maps to a glyph, ascending, from its Unicode cmap. */
export function characterMap(bytes) {
  const cmap = fontTables(bytes).get('cmap');
  if (!cmap) throw new Error('font has no cmap table');
  const subtables = [];
  for (let i = 0; i < cmap.readUInt16BE(2); i += 1) {
    const at = 4 + i * 8;
    const [platform, encoding] = [cmap.readUInt16BE(at), cmap.readUInt16BE(at + 2)];
    const offset = cmap.readUInt32BE(at + 4);
    if (platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10))) subtables.push({ offset, format: cmap.readUInt16BE(offset) });
  }
  const points = new Set();
  const full = subtables.find((table) => table.format === 12);
  if (full) {
    const at = full.offset;
    for (let i = 0; i < cmap.readUInt32BE(at + 12); i += 1) {
      const group = at + 16 + i * 12;
      for (let cp = cmap.readUInt32BE(group); cp <= cmap.readUInt32BE(group + 4); cp += 1) points.add(cp);
    }
  } else {
    const basic = subtables.find((table) => table.format === 4);
    if (!basic) throw new Error('font has no Unicode cmap in format 4 or 12');
    const at = basic.offset;
    const segments = cmap.readUInt16BE(at + 6) / 2;
    const ends = at + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const ranges = deltas + segments * 2;
    for (let i = 0; i < segments; i += 1) {
      const [start, end] = [cmap.readUInt16BE(starts + i * 2), cmap.readUInt16BE(ends + i * 2)];
      const delta = cmap.readInt16BE(deltas + i * 2);
      const range = cmap.readUInt16BE(ranges + i * 2);
      for (let cp = start; cp <= end && cp !== 0xffff; cp += 1) {
        const glyph = range ? cmap.readUInt16BE(ranges + i * 2 + range + (cp - start) * 2) : 1;
        if (glyph && (glyph + delta) & 0xffff) points.add(cp);
      }
    }
  }
  return [...points].sort((a, b) => a - b);
}

// --- publishing -------------------------------------------------------------

const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex');

// The folder's fonts of the given formats that belong to the entry, each read once.
function readFonts(font, root, formats, kind) {
  const files = readdirSync(root)
    .filter((file) => formats.has(extname(file).toLowerCase()) && !file.startsWith('.'))
    .sort();
  if (!files.length) throw new Error(`${font.id}: no ${kind} fonts in ${root}`);
  const fonts = files.map((file) => {
    const ext = extname(file).toLowerCase();
    const bytes = readFileSync(resolve(root, file));
    let meta;
    try {
      meta = describeFont(bytes);
    } catch (error) {
      throw new Error(`${font.id}/${file}: ${error.message}`);
    }
    return { file, ext, format: FORMATS[ext], bytes, meta, sha256: hashOf(bytes) };
  });
  const own = font.family ? fonts.filter(({ meta }) => meta.family === font.family) : fonts;
  if (!own.length) throw new Error(`${font.id}: no ${kind} fonts of the family ${JSON.stringify(font.family)} in ${root}`);
  return own;
}

function packageFaces(font) {
  const faces = new Map();
  for (const { file, ext, format, bytes, meta, sha256 } of readFonts(font, font.webfontRoot, WEB_FORMATS, 'web')) {
    const stem = basename(file, extname(file));
    const face = faces.get(stem) ?? { stem, meta, files: [] };
    for (const key of ['family', 'version', 'style'])
      if (face.meta[key] !== meta[key]) throw new Error(`${font.id}/${file}: ${key} ${meta[key]} differs from its other formats (${face.meta[key]})`);
    face.files.push({ ext, format, bytes, sha256, hashed: `${stem}.${sha256.slice(0, 10)}${ext}`, alias: `${stem}${ext}` });
    faces.set(stem, face);
  }
  const list = [...faces.values()];
  for (const face of list) face.files.sort((a, b) => ORDER.indexOf(a.ext) - ORDER.indexOf(b.ext));
  const versions = new Set(list.map((face) => face.meta.version));
  if (versions.size !== 1) throw new Error(`${font.id}: faces disagree on the version (${[...versions].join(', ')})`);
  return list.sort((a, b) => a.meta.family.localeCompare(b.meta.family) || a.meta.style.localeCompare(b.meta.style) || a.meta.weight[0] - b.meta.weight[0]);
}

function desktopFiles(font, version) {
  if (!font.desktopRoot) return [];
  const files = readFonts(font, font.desktopRoot, DESKTOP_FORMATS, 'desktop');
  for (const { file, meta } of files)
    if (meta.version !== version) throw new Error(`${font.id}/${file}: version ${meta.version} differs from the web fonts (${version})`);
  return files;
}

const cssString = (value) => `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

function stylesheet(font, faces, version) {
  const rules = faces.map(({ meta, files }) => {
    const lines = [
      `  font-family: ${cssString(meta.family)};`,
      `  src: ${files.map((file) => `url("${file.hashed}") format("${file.format}")`).join(',\n       ')};`,
      `  font-weight: ${meta.weight.join(' ')};`,
      `  font-style: ${meta.style};`,
      ...(meta.stretch ? [`  font-stretch: ${meta.stretch.map((value) => `${value}%`).join(' ')};`] : []),
      '  font-display: swap;',
    ];
    return `@font-face {\n${lines.join('\n')}\n}`;
  });
  const copyright = faces[0].meta.copyright.replaceAll('*/', '* /');
  return `/*! ${faces[0].meta.family} ${version} — ${canonicalUrl(`${FONT_BASE}/${font.id}/font.json`)}
 * ${copyright}
 * License: ${canonicalUrl(`${FONT_BASE}/${font.id}/${basename(font.license)}`)}
 */
${rules.join('\n\n')}
`;
}

/**
 * Every file the CDN publishes, keyed by its dist/ path, and the _headers rules
 * that make them loadable from any origin with the right cache window.
 */
export function fontCdn(registry = loadRegistry()) {
  const outputs = new Map();
  const headerRules = [crossOriginRule(FONT_BASE)];
  const index = [];
  for (const font of registry) {
    const faces = packageFaces(font);
    const version = faces[0].meta.version;
    const dir = `${FONT_BASE.slice(1)}/${font.id}`;
    const url = (file) => canonicalUrl(`${FONT_BASE}/${font.id}/${file}`);
    const license = basename(font.license);
    for (const face of faces)
      for (const file of face.files) {
        outputs.set(`${dir}/${file.hashed}`, file.bytes);
        outputs.set(`${dir}/${file.alias}`, file.bytes);
        headerRules.push([`/${dir}/${file.hashed}`, IMMUTABLE_CACHE], [`/${dir}/${file.alias}`, ALIAS_CACHE]);
      }
    outputs.set(`${dir}/font.css`, stylesheet(font, faces, version));
    const licenseBytes = readFileSync(font.licensePath);
    outputs.set(`${dir}/${license}`, licenseBytes);
    const desktop = desktopFiles(font, version);
    for (const file of desktop) {
      outputs.set(`${dir}/desktop/${file.file}`, file.bytes);
      headerRules.push([`/${dir}/desktop/${file.file}`, ALIAS_CACHE]);
    }
    const folder = `${font.id}-${version}`;
    const archive = zipArchive([
      ...desktop.map((file) => [`${folder}/desktop/${file.file}`, file.bytes]),
      ...faces.flatMap((face) => face.files.map((file) => [`${folder}/web/${file.alias}`, file.bytes])),
      [`${folder}/${license}`, licenseBytes],
    ]);
    outputs.set(`${dir}/${font.id}.zip`, archive);
    headerRules.push([`/${dir}/${font.id}.zip`, ALIAS_CACHE]);
    const manifest = {
      id: font.id,
      family: [...new Set(faces.map((face) => face.meta.family))],
      version,
      stylesheet: url('font.css'),
      license: url(license),
      faces: faces.map(({ meta, files }) => ({
        family: meta.family,
        subfamily: meta.subfamily,
        weight: meta.weight.join(' '),
        style: meta.style,
        ...(meta.stretch ? { stretch: meta.stretch.map((value) => `${value}%`).join(' ') } : {}),
        files: files.map((file) => ({ format: file.format, url: url(file.hashed), alias: url(file.alias), sha256: file.sha256, bytes: file.bytes.length })),
      })),
      desktop: desktop.map((file) => ({ subfamily: file.meta.subfamily, weight: file.meta.weight.join(' '), format: file.format, url: url(`desktop/${file.file}`), sha256: file.sha256, bytes: file.bytes.length })),
      archive: { url: url(`${font.id}.zip`), sha256: hashOf(archive), bytes: archive.length },
    };
    outputs.set(`${dir}/font.json`, `${JSON.stringify(manifest, null, 2)}\n`);
    headerRules.push([`/${dir}/${license}`, LICENSE_CACHE]);
    index.push({ id: font.id, family: manifest.family, version, stylesheet: manifest.stylesheet, manifest: url('font.json') });
  }
  outputs.set(`${FONT_BASE.slice(1)}/index.json`, `${JSON.stringify({ fonts: index }, null, 2)}\n`);
  return { outputs, headerRules, index };
}
