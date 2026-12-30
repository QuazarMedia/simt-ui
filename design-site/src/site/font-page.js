import { downGlyph as down, esc } from './html.js';
import { ar, faceStack, faceStyle, pageFamilies, section } from './font-families.js';
import { familyDetails } from './font-specimens.js';
import { cdnSection, downloadSection, licenseSection } from './font-use.js';

/**
 * The Font page at /font: the pair, Simt Display and Simt Text, presented in
 * their own letters, and Simt Font, the earlier single family, beside them,
 * with every way to use them from the CDN that is published beside the page.
 *
 * Nothing here restates a font. Each family's record (font-families.js) holds
 * what its files cannot tell; the rest comes from the CDN, so a font release
 * reaches this page on the next site build.
 */

export const FONT_ROUTE = 'font';

// The two voices beside each other, and the shapes to compare. A shape is
// drawn once per family on one spot: Simt Display filled, Simt Text in outline.
const VOICE_LINES = { latin: 'Long bolt, 2030', arabic: 'هو موقف' };
const partings = (display, text) => [
  ['o', 'The orbit', `Open in ${display.name}, closed in ${text.name}. O and Q follow.`],
  ['م', 'Meem', `The same orbit in Arabic: meem opens in ${display.name} and closes in ${text.name}.`],
  ['g', 'The tail of g', `Long and fine in ${display.name}, short and sturdy in ${text.name}.`],
  ['lt', 'The feet of l and t', `${display.name} reaches further and ends finer.`],
  ['0', 'The zero', `Dotted in ${display.name}; plain and narrow in ${text.name}.`],
  ['ه\u200d', 'Initial heh', 'Shared: one winding stroke in both, so it does not read as a zero.'],
];

const SAMPLES = {
  mixed: { heading: 'Hold your bearing, الزم سمتك', text: 'Simt سمت means azimuth, the bearing a traveller holds. Set the needle, keep the line, and read the ground as it comes. الزم سمتك، فالطريق لمن عرف وجهته.' },
  latin: { heading: 'Hold your bearing', text: 'A compass does not say where to go. It says which way you are facing, and that is enough to begin. Take the bearing, walk towards the farthest thing you can see on it, and take it again when you get there.' },
  arabic: { heading: 'الزم سمتك', text: 'السمت هو الاتجاه الذي يلزمه المسافر. البوصلة لا تقول لك إلى أين تذهب، لكنها تقول لك إلى أين تتجه، وذلك يكفي للبداية.' },
};

const degrees = (font) => `${font.cut}°`;
// A bearing as the dial names it: the angle and the family's own word.
const bearing = (font) => `${degrees(font)} ${esc(font.name.split(' ').at(-1))}`;
const point = (radius, angle) => {
  const radians = (angle * Math.PI) / 180;
  return [200 + Math.sin(radians) * radius, 200 - Math.cos(radians) * radius].map((value) => value.toFixed(1));
};

// Half a needle: short of the names of the cardinal points.
const NEEDLE = 74;

// A compass set in the pair: the ring names both fonts, the cardinal points
// carry their Arabic names, and two needles stand on the two bearings, one
// filled and one in outline, each named with its angle.
function compass([display, text]) {
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const long = i % 18 === 0 ? 22 : i % 6 === 0 ? 14 : 7;
    return `<line x1="200" y1="50" x2="200" y2="${50 + long}" transform="rotate(${i * 5} 200 200)"${i % 18 === 0 ? ' class="tick-major"' : ''}/>`;
  }).join('');
  const cardinals = [['N', 'شمال', 0], ['E', 'شرق', 90], ['S', 'جنوب', 180], ['W', 'غرب', 270]].map(([latin, arabic, angle]) => [latin, arabic, ...point(104, angle).map(Number)]);
  const points = cardinals.map(([latin, , x, y]) => `<text class="compass-point" x="${x}" y="${y - 1}">${latin}</text>`).join('');
  const pointsArabic = cardinals.map(([, arabic, x, y]) => `<text class="compass-point-ar" lang="ar" x="${x}" y="${y + 14}">${arabic}</text>`).join('');
  const needle = (font, form, radius) => {
    const [x, y] = point(radius, font.cut);
    return `<g class="needle-${form}"><g transform="rotate(${font.cut} 200 200)"><path d="M200 ${200 - NEEDLE} L210 200 L200 ${200 + NEEDLE} L190 200 Z"/></g><path class="compass-arc" d="M200 ${200 - radius} A${radius} ${radius} 0 0 1 ${x} ${y}"/></g>`;
  };
  const label = `A compass with two needles. ${display.name} stands on ${display.cut} degrees, filled. ${text.name} stands on ${text.cut} degrees, in outline.`;
  return `<figure class="font-compass"><svg viewBox="0 0 400 400" role="img" aria-labelledby="compass-title" style="${faceStyle(text.name)}"><title id="compass-title">${esc(label)}</title><defs><path id="compass-ring" d="M200 200 m-166 0 a166 166 0 1 1 332 0 a166 166 0 1 1 -332 0"/></defs><circle class="compass-rim" cx="200" cy="200" r="190"/><circle class="compass-face" cx="200" cy="200" r="150"/><g class="compass-ticks">${ticks}</g>${points}<text class="compass-ring"><textPath href="#compass-ring" textLength="1036" lengthAdjust="spacing">${esc(`${display.name} · ${text.name} · Azimuth · Bearing · Latin · Arabic ·`.toUpperCase())}</textPath></text>${pointsArabic}${needle(text, 'outline', 36)}${needle(display, 'filled', 50)}<circle class="compass-hub" cx="200" cy="200" r="7"/><g class="compass-degrees"><text x="250" y="150">${bearing(display)}</text><text x="184" y="150" text-anchor="end">${bearing(text)}</text></g></svg><figcaption><ul class="bearing-legend"><li><i class="swatch-filled" aria-hidden="true"></i>${esc(display.name)}, cut at ${degrees(display)}</li><li><i class="swatch-outline" aria-hidden="true"></i>${esc(text.name)}, cut at ${degrees(text)}</li></ul>The bearing cut, above the horizontal: rising right in Latin, left in Arabic.</figcaption></figure>`;
}

function hero(pair) {
  const [display, text] = pair;
  const facts = [
    ['Families', pair.map((font) => esc(font.name)).join(' · ')],
    ['Weights', `<bdi>${pair.map((font) => `${font.faces.length} in ${esc(font.name)}`).join(', ')}</bdi>`],
    ['Scripts', `Latin · ${ar('العربية')}`],
    ['Characters', [...new Set(pair.map((font) => font.characters.length))].join(' · ')],
  ];
  return `<section class="font-hero"><div class="font-hero-copy"><p class="eyebrow">${pair.map(({ name, manifest }) => esc(`${name} ${manifest.version}`.toUpperCase())).join(' · ')} · SIL OFL 1.1</p><h1 class="font-display"><span>Simt</span> ${ar('سمت')}</h1><p class="hero-lede">Two Latin and Arabic typefaces on one skeleton: ${esc(display.name)} for headings, ${esc(text.name)} for reading. Simt, ${ar('سمت')}, means azimuth: the bearing a traveller holds.</p><div class="hero-actions simt-craft"><a class="simt-action simt-action--primary simt-action--large" href="#cdn"><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Use them from the CDN</span>${down}</a><a class="simt-action simt-action--secondary simt-action--large" href="#download"><span class="simt-label">Download the files</span>${down}</a></div><dl class="font-facts">${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl></div>${compass(pair)}</section>`;
}

// What the two share, drawn by every letter of both.
function sharedRules(pair) {
  const cuts = pair.map((font) => `${degrees(font)} in ${font.name}`).join(' and ');
  const cards = [
    ['Bearing wedges', `Every stem and Arabic tooth starts on one cut: ${cuts}. It rises to the right in Latin and to the left in Arabic, the way each script reads.`, `<span>Il</span> ${ar('ال')}`],
    ['One nib', 'An oval nib draws every stroke in both scripts, so horizontals run thinner than verticals and the confusable pairs read apart.', '<span>rn m · cl d</span>'],
    ['Horizon finals', 'Arabic finals sweep low and flat, a horizon under the line.', ar('ـن ـى ـس')],
    ['Matched heights', 'Alef, lam and kaf stand with the Latin ascenders and capitals, so a mixed line reads as one size.', `<span>Kaf</span> ${ar('كاف')}`],
  ];
  return `<ol class="font-rules">${cards.map(([title, text, sample]) => `<li><p class="font-rule-sample" aria-hidden="true">${sample}</p><h3>${title}</h3><p>${esc(text)}</p></li>`).join('')}</ol>`;
}

function voices(pair) {
  const [display, text] = pair;
  const sides = pair
    .map((font) => `<figure class="font-voice" style="${faceStyle(font.name)}"><figcaption>${esc(font.name)} · ${degrees(font)}</figcaption><p>${VOICE_LINES.latin}</p><p lang="ar" dir="rtl">${VOICE_LINES.arabic}</p></figure>`)
    .join('');
  const drawn = (font, form, shape) => `<text class="parting-${form}" style="${faceStyle(font.name)}" x="100" y="112">${shape}</text>`;
  const overlays = partings(display, text)
    .map(([shape, title, note]) => `<li><svg viewBox="0 0 200 160" aria-hidden="true">${drawn(display, 'filled', shape)}${drawn(text, 'outline', shape)}</svg><h3>${title}</h3><p>${esc(note)}</p></li>`)
    .join('');
  const uses = pair.map((font) => `<div style="${faceStyle(font.name)}"><dt>${esc(font.name)}</dt><dd>${esc(font.use)}</dd></div>`).join('');
  return section({
    id: 'voices',
    className: 'font-voices',
    eyebrow: 'ONE SKELETON, TWO VOICES',
    title: 'The same bones. A different bearing.',
    lede: `Letter proportions, nib, slanted dot and flat endings are shared. The cut turns from ${degrees(display)} to ${degrees(text)}, and o, O, Q and meem open in ${display.name} and close in ${text.name}.`,
    body: `<div class="font-voice-pair">${sides}</div><p class="bearing-legend parting-key"><span><i class="swatch-filled" aria-hidden="true"></i>${esc(display.name)}, filled</span><span><i class="swatch-outline" aria-hidden="true"></i>${esc(text.name)}, in outline</span></p><ul class="font-partings">${overlays}</ul>${sharedRules(pair)}<dl class="font-uses">${uses}</dl>`,
  });
}

// One field of the tester, with the controls that set it. The weights offered
// are those of the family chosen.
function testerField(families, { kind, label, font, weight, size, range, rows }) {
  const weights = (family) => family.faces.map((face) => [face.weight, face.subfamily]);
  const options = families.map((family) => `<option value="${esc(faceStack(family.name))}" data-weights="${esc(JSON.stringify(weights(family)))}"${family === font ? ' selected' : ''}>${esc(family.name)}</option>`).join('');
  const weightOptions = weights(font).map(([value, name]) => `<option value="${value}"${value === weight ? ' selected' : ''}>${esc(name)}</option>`).join('');
  return `<div class="tester-field" data-tester-field="${kind}" style="${faceStyle(font.name)};--weight:${weight};--size:${size}px"><div class="tester-controls" data-tester-controls hidden><label>${label} family <select data-family>${options}</select></label><label>Weight <select data-weight>${weightOptions}</select></label><label class="tester-size"><span>Size <output data-size-value>${size} px</output></span><input type="range" min="${range[0]}" max="${range[1]}" step="1" value="${size}" aria-label="${label} size" data-size></label></div><textarea class="tester-text" aria-label="${label}" dir="auto" rows="${rows}" spellcheck="false">${esc(SAMPLES.mixed[kind])}</textarea></div>`;
}

function tester(families) {
  const [display, text] = families;
  const samples = [['mixed', 'Both scripts'], ['latin', 'Latin'], ['arabic', 'Arabic']]
    .map(([id, label], i) => `<button type="button" class="pill pill-sm" data-sample="${id}" aria-pressed="${i === 0}">${label}</button>`)
    .join('');
  const heading = testerField(families, { kind: 'heading', label: 'Heading', font: display, weight: display.regular.weight, size: 56, range: [24, 160], rows: 1 });
  const paragraph = testerField(families, { kind: 'text', label: 'Paragraph', font: text, weight: text.regular.weight, size: 18, range: [12, 32], rows: 3 });
  return section({
    id: 'tester',
    className: 'font-tester',
    eyebrow: 'TYPE TESTER',
    title: 'Write something with them.',
    lede: 'A heading above a paragraph, both yours to change. Arabic runs right to left on its own.',
    body: `<div class="pill-row tester-samples" role="group" aria-label="Sample text" data-samples="${esc(JSON.stringify(SAMPLES))}" hidden>${samples}</div><div class="tester-sheet">${heading}${paragraph}</div>`,
  });
}

/** The page body: everything under the site header. */
export function fontPageBody(families = pageFamilies()) {
  const pair = families.filter((font) => !font.earlier);
  const [display, text] = pair;
  return `<main id="main-content" class="font-page" data-font-page style="${faceStyle(display.name, '--display')};${faceStyle(text.name, '--text')}"><div class="breadcrumb"><a href="/">Design</a><span aria-hidden="true">/</span><span>${esc(pair.map((font) => font.name).join(' and '))}</span></div>${hero(pair)}
  ${voices(pair)}
  ${tester(families)}
  ${familyDetails(families)}
  ${cdnSection(families)}
  ${downloadSection(families)}
  ${licenseSection(families)}</main>`;
}
