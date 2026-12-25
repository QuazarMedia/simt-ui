import { codeBlock, esc } from './html.js';
import { FONT_BASE, characterMap, fontCdn } from './font-cdn.js';

/**
 * The Simt Font page at /font: the typeface presented in its own letters, and
 * every way to use it, from the CDN that is published beside the page.
 *
 * Nothing here restates the font. The version, faces, file sizes, hashes and
 * URLs come from the CDN manifest, and the character set from the font's own
 * cmap, so a font release reaches this page on the next site build.
 */

export const FONT_ROUTE = 'font';
export const FONT_ID = 'simt-font';

// The vertical metrics the font is drawn to (simt-font/README.md, "Technical
// specifications" and "The design rules"), in font units.
const METRICS = [
  ['ascender', 'Ascender', 750],
  ['cap', 'Cap height', 700],
  ['teeth', 'Arabic teeth', 580],
  ['x-height', 'x-height', 520],
  ['baseline', 'Baseline', 0],
  ['descender', 'Descender', -220],
];

// Advances in font units, measured from the Regular master with HarfBuzz, so
// the anatomy figure's guides span the two words exactly.
const ANATOMY = { latin: 'Hxgl', latinWidth: 2106, arabic: 'سمت', arabicWidth: 2289, gap: 520 };

const SAMPLES = {
  latin: 'Sphinx of black quartz, judge my vow. Hold your bearing: every stem starts on one cut, at 22°.',
  arabic: 'نص حكيم له سر قاطع وذو شأن عظيم مكتوب على ثوب أخضر ومغلف بجلد أزرق',
  mixed: 'Simt سمت means azimuth — the bearing a traveller holds. الزم سمتك.',
};

const WATERFALL = [14, 18, 24, 32, 48, 72];

// The character set, grouped the way a reader looks for a character. A code
// point falls in the first group whose test it passes; spaces, joiners and
// directional marks have no shape to show and are counted but not drawn.
const INVISIBLE = (cp) => cp <= 0x20 || (cp >= 0x7f && cp <= 0xa0) || cp === 0xad || (cp >= 0x2000 && cp <= 0x200f) || (cp >= 0x2028 && cp <= 0x202f) || (cp >= 0x2060 && cp <= 0x206f) || cp === 0xfeff;
const GROUPS = [
  ['capitals', 'Capitals', (cp) => cp >= 0x41 && cp <= 0x5a],
  ['lowercase', 'Lowercase', (cp) => cp >= 0x61 && cp <= 0x7a],
  ['figures', 'Figures', (cp) => (cp >= 0x30 && cp <= 0x39) || (cp >= 0x660 && cp <= 0x669)],
  ['accented', 'Accented Latin', (cp) => (cp >= 0xc0 && cp <= 0x24f && cp !== 0xd7 && cp !== 0xf7) || (cp >= 0x1e00 && cp <= 0x1eff)],
  ['latin-marks', 'Latin marks', (cp) => (cp >= 0x2b0 && cp <= 0x36f)],
  ['arabic-marks', 'Arabic marks', (cp) => (cp >= 0x64b && cp <= 0x65f) || cp === 0x670],
  ['arabic', 'Arabic letters', (cp) => (cp >= 0x600 && cp <= 0x6ff) && !(cp >= 0x660 && cp <= 0x669)],
  ['signs', 'Punctuation and signs', () => true],
];
// A combining mark is drawn on a carrier so it has something to sit on: the
// tatweel for Arabic, a no-break space for Latin.
const COMBINING = (cp) => (cp >= 0x300 && cp <= 0x36f) || (cp >= 0x64b && cp <= 0x65f) || cp === 0x670;
const carrier = (cp) => (cp >= 0x64b ? '\u0640' : '\u00a0');
const hex = (cp) => cp.toString(16).toUpperCase().padStart(4, '0');

let published = null;
/** The Simt Font entry of the CDN: its manifest, the URLs on this origin and its characters. */
export function simtFont() {
  if (published) return published;
  const { outputs } = fontCdn();
  const dir = `${FONT_BASE.slice(1)}/${FONT_ID}`;
  const manifest = JSON.parse(outputs.get(`${dir}/font.json`));
  const regular = manifest.faces.find((face) => face.weight === '400') ?? manifest.faces[0];
  const characters = characterMap(outputs.get(`${dir}/${new URL(regular.files[0].alias).pathname.split('/').pop()}`));
  const local = (url) => new URL(url).pathname;
  published = {
    manifest,
    characters,
    stylesheet: local(manifest.stylesheet),
    preload: { href: local(regular.files[0].url), type: `font/${regular.files[0].format}` },
    local,
  };
  return published;
}

const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);
const fileName = (url) => new URL(url).pathname.split('/').pop();
const byWeight = (a, b) => Number.parseInt(a.weight, 10) - Number.parseInt(b.weight, 10);
const down = '<svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
const ar = (text) => `<span lang="ar" dir="rtl">${esc(text)}</span>`;

// A compass drawn in the font: the ring is set in Simt Font, the cardinal points
// carry their Arabic names, and the needle stands on the 22° bearing every stem
// is cut on.
function compass() {
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const long = i % 18 === 0 ? 22 : i % 6 === 0 ? 14 : 7;
    return `<line x1="200" y1="50" x2="200" y2="${50 + long}" transform="rotate(${i * 5} 200 200)"${i % 18 === 0 ? ' class="tick-major"' : ''}/>`;
  }).join('');
  const points = [
    ['N', 'شمال', 0],
    ['E', 'شرق', 90],
    ['S', 'جنوب', 180],
    ['W', 'غرب', 270],
  ]
    .map(([latin, arabic, angle]) => {
      const radians = (angle * Math.PI) / 180;
      const [x, y] = [200 + Math.sin(radians) * 104, 200 - Math.cos(radians) * 104];
      return `<text class="compass-point" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}">${latin}</text><text class="compass-point-ar" lang="ar" x="${x.toFixed(1)}" y="${(y + 24).toFixed(1)}">${arabic}</text>`;
    })
    .join('');
  return `<figure class="font-compass"><svg viewBox="0 0 400 400" role="img" aria-labelledby="compass-title"><title id="compass-title">A compass set in Simt Font. Its needle stands on the 22 degree bearing that cuts every stem.</title><defs><path id="compass-ring" d="M200 200 m-166 0 a166 166 0 1 1 332 0 a166 166 0 1 1 -332 0"/></defs><circle class="compass-rim" cx="200" cy="200" r="190"/><circle class="compass-face" cx="200" cy="200" r="150"/><g class="compass-ticks">${ticks}</g><text class="compass-ring"><textPath href="#compass-ring" textLength="1036" lengthAdjust="spacing">SIMT FONT · AZIMUTH · BEARING · DIRECTION · SPACE · LATIN · ARABIC ·</textPath></text>${points}<g class="compass-needle" transform="rotate(22 200 200)"><path class="needle-north" d="M200 62 L212 200 L188 200 Z"/><path class="needle-south" d="M200 338 L212 200 L188 200 Z"/></g><circle class="compass-hub" cx="200" cy="200" r="9"/><path class="compass-arc" d="M200 140 A60 60 0 0 1 222.5 144.4"/><text class="compass-degrees" x="230" y="160">22°</text></svg><figcaption>The bearing cut · 22° above the horizontal, rising right in Latin and left in Arabic</figcaption></figure>`;
}

// The two scripts on one set of heights, drawn at 1 SVG unit per font unit so
// every guide sits exactly where the font puts it.
function anatomy() {
  const { latin, latinWidth, arabic, arabicWidth, gap } = ANATOMY;
  const width = latinWidth + gap + arabicWidth;
  const guides = METRICS.map(([id, , value]) => `<line class="guide guide-${id}" x1="-80" x2="${width + 80}" y1="${-value}" y2="${-value}"/>`).join('');
  return `<figure class="font-anatomy"><svg viewBox="-120 -860 ${width + 240} 1180" role="img" aria-labelledby="anatomy-title"><title id="anatomy-title">${latin} and ${arabic} on the font's guides: ${METRICS.map(([, label, value]) => `${label} ${value}`).join(', ')}.</title>${guides}<text class="anatomy-word" x="0" y="0">${latin}</text><text class="anatomy-word" lang="ar" x="${width}" y="0" text-anchor="end">${arabic}</text></svg><figcaption><ul class="anatomy-legend">${METRICS.map(([id, label, value]) => `<li class="guide-${id}"><i aria-hidden="true"></i>${label} <b>${value < 0 ? `−${-value}` : value}</b></li>`).join('')}</ul></figcaption></figure>`;
}

function rules() {
  const cards = [
    ['01', 'Bearing wedges', 'Every stem and Arabic tooth starts on a cut at one fixed angle. It rises to the right in Latin and to the left in Arabic, the way each script reads.', `<span>Il</span> ${ar('ال')}`],
    ['02', 'One nib', 'An oval nib draws every stroke in both scripts, so horizontals run thinner than verticals and the confusable pairs read apart.', '<span>rn m · cl d · Il1 · O0</span>'],
    ['03', 'Horizon finals', 'Arabic finals sweep low and thin to a fine tip, a horizon under the line.', ar('ـن ـى ـس')],
    ['04', 'Matched heights', 'Alef, lam and kaf reach the Latin cap height, and the teeth stand a little over the x-height, so a mixed line reads as one size.', `<span>Kaf</span> ${ar('كاف')}`],
  ];
  return `<ol class="font-rules">${cards.map(([n, title, text, sample]) => `<li><p class="font-rule-sample" aria-hidden="true">${sample}</p><span class="font-rule-number">${n}</span><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol>`;
}

function tester() {
  const pill = (attr, value, label, pressed) => `<button type="button" class="pill pill-sm" ${attr}="${value}" aria-pressed="${pressed}">${label}</button>`;
  return `<section class="font-section font-tester" id="tester" aria-labelledby="tester-title"><div class="font-section-head"><p class="eyebrow">TYPE TESTER</p><h2 id="tester-title">Write something with it.</h2><p>The text below is yours to change. Arabic runs right to left on its own.</p></div><div class="tester-controls" data-tester-controls hidden><div class="pill-row" role="group" aria-label="Weight">${pill('data-weight', '300', 'Light', false)}${pill('data-weight', '400', 'Regular', true)}${pill('data-weight', '500', 'Medium', false)}${pill('data-weight', '600', 'SemiBold', false)}${pill('data-weight', '700', 'Bold', false)}</div><div class="pill-row" role="group" aria-label="Sample text">${pill('data-sample', 'mixed', 'Both scripts', true)}${pill('data-sample', 'latin', 'Latin', false)}${pill('data-sample', 'arabic', 'Arabic', false)}</div><label class="tester-size"><span>Size <output data-size-value>56 px</output></span><input type="range" min="16" max="160" step="2" value="56" data-size></label></div><label class="visually-hidden" for="font-tester-text">Text set in Simt Font</label><textarea id="font-tester-text" class="tester-text" dir="auto" rows="3" spellcheck="false" data-tester data-samples="${esc(JSON.stringify(SAMPLES))}">${esc(SAMPLES.mixed)}</textarea></section>`;
}

function waterfall() {
  // Each Arabic run is its own isolate, so the bidi algorithm never pulls a
  // neighbouring figure or stop into the wrong script.
  const line = `Hold your bearing. ${ar('الزم سمتك.')} 0123456789 ${ar('٠١٢٣٤٥٦٧٨٩')}`;
  const rows = () =>
    WATERFALL.map((px) => `<li style="--size:${px}px"><span class="waterfall-size">${px}</span><p>${line}</p></li>`).join('');
  return `<section class="font-section" id="waterfall" aria-labelledby="waterfall-title"><div class="font-section-head"><p class="eyebrow">WATERFALL</p><h2 id="waterfall-title">From a caption to a headline.</h2><p>The same line from 14 to 72 pixels, in every weight, with both sets of figures.</p></div><div class="waterfall"><div><h3>Light <span>300</span></h3><ol class="waterfall-rows" data-weight="300">${rows()}</ol></div><div><h3>Regular <span>400</span></h3><ol class="waterfall-rows" data-weight="400">${rows()}</ol></div><div><h3>Medium <span>500</span></h3><ol class="waterfall-rows" data-weight="500">${rows()}</ol></div><div><h3>SemiBold <span>600</span></h3><ol class="waterfall-rows" data-weight="600">${rows()}</ol></div><div><h3>Bold <span>700</span></h3><ol class="waterfall-rows" data-weight="700">${rows()}</ol></div></div></section>`;
}

function characterSet(characters) {
  const groups = new Map(GROUPS.map(([id, label]) => [id, { id, label, points: [] }]));
  let hidden = 0;
  for (const cp of characters) {
    if (INVISIBLE(cp)) {
      hidden += 1;
      continue;
    }
    const [id] = GROUPS.find(([, , test]) => test(cp));
    groups.get(id).points.push(cp);
  }
  const shown = characters.length - hidden;
  const cell = (cp) => `<li data-cp="${hex(cp)}">${esc(COMBINING(cp) ? carrier(cp) + String.fromCodePoint(cp) : String.fromCodePoint(cp))}</li>`;
  const lists = [...groups.values()]
    .filter((group) => group.points.length)
    .map((group) => {
      const arabic = group.id.startsWith('arabic');
      return `<div class="glyph-group"><h3>${group.label} <span>${group.points.length}</span></h3><ol class="glyph-grid" aria-label="${group.label}"${arabic ? ' lang="ar" dir="rtl"' : ''}>${group.points.map(cell).join('')}</ol></div>`;
    })
    .join('');
  return `<section class="font-section" id="characters" aria-labelledby="characters-title"><div class="font-section-head"><p class="eyebrow">CHARACTER SET</p><h2 id="characters-title">${characters.length} characters, in five weights.</h2><p>Every character the font maps, read from the font itself, in Light, Regular, Medium, SemiBold and Bold. Point at one, or move through a group with the arrow keys, to see it up close; Enter copies it. ${shown} are drawn here; the other ${hidden} are spaces, joiners and direction marks, which have no shape to show.</p></div><div class="glyph-browser" data-glyph-browser><div class="glyph-groups">${lists}</div><aside class="glyph-loupe" aria-hidden="true" data-glyph-loupe hidden><p class="glyph-loupe-pair"><span data-loupe-light>${esc(String.fromCodePoint(0x633))}</span><span data-loupe-regular>${esc(String.fromCodePoint(0x633))}</span><span data-loupe-medium>${esc(String.fromCodePoint(0x633))}</span><span data-loupe-semibold>${esc(String.fromCodePoint(0x633))}</span><span data-loupe-bold>${esc(String.fromCodePoint(0x633))}</span></p><p class="glyph-loupe-code" data-loupe-code>U+0633</p><p class="glyph-loupe-hint">Light · Regular · Medium · SemiBold · Bold</p></aside></div></section>`;
}

function cdn(font) {
  const { manifest } = font;
  const link = `<link rel="stylesheet" href="${manifest.stylesheet}">`;
  const css = `body {\n  font-family: "${manifest.family[0]}", system-ui, sans-serif;\n}\n/* Light is 300, Regular 400, Medium 500, SemiBold 600 and Bold 700, so strong text and headings take Bold. */`;
  const imported = `@import url("${manifest.stylesheet}");`;
  const copy = (value, label) => `<button type="button" class="pill pill-sm font-copy" data-copy="${esc(value)}" data-copy-label="${esc(label)}" hidden>Copy</button>`;
  const step = (n, title, text, code, label) => `<li><span class="font-step-number">${n}</span><div><h3>${title}</h3><p>${text}</p><div class="font-code">${codeBlock(code, label)}${copy(code, label)}</div></div></li>`;
  const faces = [...manifest.faces].sort(byWeight);
  const rows = [
    ['Stylesheet', manifest.stylesheet, 'Every @font-face rule. Revalidated on each request, so a release reaches you at once.'],
    ['Manifest', new URL('font.json', manifest.stylesheet).href, 'Family, version, faces, URLs, sizes and SHA-256 hashes, as JSON.'],
    ['Font index', new URL('../index.json', manifest.stylesheet).href, 'Every font this CDN publishes.'],
    ...faces.flatMap((face) =>
      face.files.flatMap((file) => [
        [`${face.subfamily} ${file.format.toUpperCase()}`, file.url, `${size(file.bytes)} · content-addressed, cached for a year. Pin this URL to freeze a version.`],
        [`${face.subfamily} ${file.format.toUpperCase()}, latest`, file.alias, `${size(file.bytes)} · always the current release, cached for a day.`],
      ]),
    ),
    ['License', manifest.license, 'SIL Open Font License 1.1.'],
  ];
  return `<section class="font-section font-cdn" id="cdn" aria-labelledby="cdn-title"><div class="font-section-head"><p class="eyebrow">USE IT FROM THE CDN</p><h2 id="cdn-title">Two lines, nothing to host.</h2><p>The files are served from ${esc(new URL(manifest.stylesheet).host)} to any origin, with CORS open and the font files cached as long as they stay the same. This page loads the font exactly this way.</p></div><ol class="font-steps">${step('01', 'Link the stylesheet', 'In the <code>&lt;head&gt;</code> of your page. Or import it from your own CSS: <code>' + esc(imported) + '</code>', link, 'Stylesheet link')}${step('02', 'Name the family', 'Both scripts are in the one family, so Arabic text needs no second font.', css, 'CSS font-family')}</ol><div class="font-url-table table-scroll" tabindex="0" role="region" aria-label="Every CDN URL"><table><caption>Every URL the CDN publishes for ${esc(manifest.family[0])} ${esc(manifest.version)}</caption><thead><tr><th scope="col">File</th><th scope="col">URL</th><th scope="col">Notes</th></tr></thead><tbody>${rows.map(([name, url, note]) => `<tr><th scope="row">${esc(name)}</th><td><a href="${esc(font.local(url))}"><code>${esc(url)}</code></a></td><td>${esc(note)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

function downloads(font) {
  const { manifest } = font;
  const desktop = [...manifest.desktop].sort(byWeight);
  const web = [...manifest.faces].sort(byWeight).flatMap((face) => face.files.map((file) => ({ face, file })));
  const card = (href, title, detail) => `<li><a href="${esc(font.local(href))}" download><span class="download-title">${esc(title)}</span><span class="download-detail">${esc(detail)}</span>${down}</a></li>`;
  const selfHost = web
    .map(({ face, file }) => `@font-face {\n  font-family: "${face.family}";\n  src: url("/fonts/${fileName(file.alias)}") format("${file.format}");\n  font-weight: ${face.weight};\n  font-style: ${face.style};\n  font-display: swap;\n}`)
    .join('\n\n');
  return `<section class="font-section font-download" id="download" aria-labelledby="download-title"><div class="font-section-head"><p class="eyebrow">DOWNLOAD</p><h2 id="download-title">Take the files with you.</h2><p>Install the TrueType files on a computer for documents and design tools, or host the web fonts yourself. The family archive holds both, with the license.</p></div><div class="font-archive-row simt-craft"><a class="simt-action simt-action--primary simt-action--large" href="${esc(font.local(manifest.archive.url))}" download><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Download the family</span>${down}</a><p>ZIP · ${size(manifest.archive.bytes)} · ${manifest.desktop.length + manifest.faces.reduce((sum, face) => sum + face.files.length, 0)} fonts and the license</p></div><div class="download-groups"><div><h3>Desktop</h3><p>Open a file and choose Install.</p><ul class="download-list">${desktop.map((file) => card(file.url, `${manifest.family[0]} ${file.subfamily}`, `TTF · ${size(file.bytes)}`)).join('')}</ul></div><div><h3>Web</h3><p>Put these beside your site and point an @font-face at them.</p><ul class="download-list">${web.map(({ face, file }) => card(file.alias, `${face.family} ${face.subfamily}`, `${file.format.toUpperCase()} · ${size(file.bytes)}`)).join('')}</ul></div></div><div class="font-self-host"><h3>Self-hosting</h3><p>With the web fonts saved under <code>/fonts/</code> on your own site:</p><div class="font-code">${codeBlock(selfHost, 'Self-hosted @font-face rules')}<button type="button" class="pill pill-sm font-copy" data-copy="${esc(selfHost)}" data-copy-label="Self-hosted @font-face rules" hidden>Copy</button></div></div></section>`;
}

function license(font) {
  const { manifest } = font;
  return `<section class="font-section font-license" id="license" aria-labelledby="license-title"><p class="eyebrow">LICENSE</p><h2 id="license-title">Free to use, change and share.</h2><p>${esc(manifest.family[0])} is licensed under the SIL Open Font License 1.1. Use it in any project, commercial included, embed it, and modify it. Ship the license with the fonts, and do not sell the fonts on their own. No reserved font name is set, so a modified version may keep the name if it says that it is modified.</p><p class="font-credit">Designed by <a href="https://saidelimam.com">Said Elimam</a> · Version ${esc(manifest.version)} · <a href="${esc(font.local(manifest.license))}">Read the license <span aria-hidden="true">↗</span></a></p></section>`;
}

/** The page body: everything under the site header. */
export function fontPageBody(font = simtFont()) {
  const { manifest, characters } = font;
  const faces = [...manifest.faces].sort(byWeight);
  return `<main id="main-content" class="font-page" data-font-page><div class="breadcrumb"><a href="/">Design</a><span aria-hidden="true">/</span><span>Font</span></div><section class="font-hero"><div class="font-hero-copy"><p class="eyebrow">${esc(manifest.family[0].toUpperCase())} · VERSION ${esc(manifest.version)} · SIL OFL 1.1</p><h1 class="font-display"><span>Simt</span> ${ar('سمت')}</h1><p class="hero-lede">A Latin and Arabic typeface on the theme of direction, compass and space. Simt, ${ar('سمت')}, means azimuth: the bearing a traveller holds.</p><div class="hero-actions simt-craft"><a class="simt-action simt-action--primary simt-action--large" href="#cdn"><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Use it from the CDN</span>${down}</a><a class="simt-action simt-action--secondary simt-action--large" href="#download"><span class="simt-label">Download the files</span>${down}</a></div><dl class="font-facts"><div><dt>Weights</dt><dd>${faces.map((face) => esc(face.subfamily)).join(' · ')}</dd></div><div><dt>Scripts</dt><dd>Latin · ${ar('العربية')}</dd></div><div><dt>Characters</dt><dd>${characters.length}</dd></div><div><dt>License</dt><dd>OFL 1.1</dd></div></dl></div>${compass()}</section>
  ${tester()}
  <section class="font-section" id="anatomy" aria-labelledby="anatomy-title-text"><div class="font-section-head"><p class="eyebrow">ANATOMY</p><h2 id="anatomy-title-text">Four rules draw every letter.</h2><p>One nib, one cut and one set of heights serve both scripts, so Latin and Arabic sit on a line as equals.</p></div>${anatomy()}${rules()}</section>
  ${waterfall()}
  ${characterSet(characters)}
  ${cdn(font)}
  ${downloads(font)}
  ${license(font)}</main>`;
}
