import { esc } from './html.js';
import { FONT_BASE, characterMap, fontCdn } from './font-cdn.js';

/**
 * The families the Font page presents. A record holds only what the font files
 * cannot tell: the family's role, its bearing cut in degrees, the sizes its
 * waterfall shows and the heights its anatomy guides stand on, in font units
 * (scripts/font-page.test.js holds them to the fonts). Family names, weights,
 * versions, files, URLs and characters come from the CDN.
 */
export const FONT_ID = 'simt-font';

export const FAMILIES = [
  {
    id: 'simt-display',
    role: 'headings',
    use: 'Headings and display lines, from about 24 px up.',
    cut: 30,
    sizes: [24, 32, 48, 72, 96],
    heights: { ascender: 750, cap: 700, teeth: 406, 'x-height': 520, baseline: 0, descender: -220 },
  },
  {
    id: 'simt-text',
    role: 'body text',
    use: 'Body and interface text, below about 24 px.',
    cut: 9,
    sizes: [12, 14, 16, 18, 20, 22],
    heights: { ascender: 756, cap: 700, teeth: 406, 'x-height': 540, baseline: 0, descender: -224 },
  },
  {
    id: FONT_ID,
    role: 'the earlier single family',
    use: 'The earlier single family. It stays as it is, so what already uses it does not change.',
    earlier: true,
    cut: 22,
    sizes: [14, 18, 24, 32, 48, 72],
    heights: { ascender: 750, cap: 700, teeth: 580, 'x-height': 520, baseline: 0, descender: -220 },
  },
];

/**
 * The faces the site itself is set in, and the only ones its pages may load:
 * styles/type.less names the families, and the files are the CDN's. The regular
 * two are what every page shows first.
 */
export const SITE_FACES = [
  { id: 'simt-display', weight: '400' },
  { id: 'simt-text', weight: '400' },
  { id: 'simt-text', weight: '600' },
];

export const byWeight = (a, b) => Number.parseInt(a.weight, 10) - Number.parseInt(b.weight, 10);
export const fileName = (url) => new URL(url).pathname.split('/').pop();
export const fileSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);
export const ar = (text) => `<span lang="ar" dir="rtl">${esc(text)}</span>`;
export const cssFamily = (name) => `"${name}", system-ui, sans-serif`;
/** A family's font stack as a style attribute holds it, and the style that hands it to an element. */
export const faceStack = (name) => `'${name}', system-ui, sans-serif`;
export const faceStyle = (name, property = '--face') => `${property}:${faceStack(name)}`;

/** A section of the page, with its eyebrow, heading and opening line. */
export const section = ({ id, className = '', eyebrow, title, lede, body }) =>
  `<section class="showcase-section ${className}" id="${id}" aria-labelledby="${id}-title"><div class="showcase-section-head"><p class="eyebrow">${eyebrow}</p><h2 id="${id}-title">${title}</h2><p>${lede}</p></div>${body}</section>`;

let outputs = null;
const published = new Map();
/** A font of the CDN: its manifest, the URLs on this origin and its characters. */
export function cdnFont(id) {
  if (published.has(id)) return published.get(id);
  outputs ??= fontCdn().outputs;
  const dir = `${FONT_BASE.slice(1)}/${id}`;
  const manifest = JSON.parse(outputs.get(`${dir}/font.json`));
  const faces = [...manifest.faces].sort(byWeight);
  const regular = faces.find((face) => face.weight === '400') ?? faces[0];
  const local = (url) => new URL(url).pathname;
  const font = {
    manifest,
    name: manifest.family[0],
    faces,
    regular,
    characters: characterMap(outputs.get(`${dir}/${fileName(regular.files[0].alias)}`)),
    stylesheet: local(manifest.stylesheet),
    preload: { href: local(regular.files[0].url), type: `font/${regular.files[0].format}` },
    local,
  };
  published.set(id, font);
  return font;
}

/** The stylesheet of every family the site is set in. */
export const siteStylesheets = () => [...new Set(SITE_FACES.map(({ id }) => cdnFont(id).stylesheet))];

/** Where this origin serves a face of the site. */
export const siteFaceFile = ({ id, weight }) => {
  const font = cdnFont(id);
  return font.local(font.faces.find((face) => face.weight === weight).files[0].url);
};

/** Every family of the page: its record with what the CDN publishes of it. */
export const pageFamilies = () => FAMILIES.map((record) => ({ ...record, ...cdnFont(record.id) }));
