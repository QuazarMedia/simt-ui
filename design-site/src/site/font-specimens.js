import { esc } from './html.js';
import { ar, faceStack, faceStyle, section } from './font-families.js';

// Each family in detail: its anatomy and waterfall in a panel of its own, then
// the character set. With script one panel shows at a time and the character
// set follows it; without script every panel is there, one below the other.

const METRICS = [
  ['ascender', 'Ascender'],
  ['cap', 'Cap height'],
  ['teeth', 'Arabic teeth'],
  ['x-height', 'x-height'],
  ['baseline', 'Baseline'],
  ['descender', 'Descender'],
];

// The two words stand at the two ends of one measure, wider than any family
// sets them, so no advance width has to be known. The Arabic word is one whose
// teeth and alef reach the guides.
const ANATOMY = { latin: 'Hxgl', arabic: 'سمتنا', width: 5200 };

// The character set, grouped the way a reader looks for a character. A code
// point falls in the first group whose test it passes, so a currency or a key
// that sits in another group's range is left out of that range or listed first.
// Spaces, joiners and directional marks have no shape to show and are counted
// but not drawn.
const SHAPELESS = /[\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}]/u;
const INVISIBLE = (cp) => SHAPELESS.test(String.fromCodePoint(cp));
const among = (characters, cp) => characters.includes(String.fromCodePoint(cp));
const GROUPS = [
  ['capitals', 'Capitals', (cp) => cp >= 0x41 && cp <= 0x5a],
  ['lowercase', 'Lowercase', (cp) => cp >= 0x61 && cp <= 0x7a],
  ['figures', 'Figures', (cp) => (cp >= 0x30 && cp <= 0x39) || (cp >= 0x660 && cp <= 0x669)],
  ['small-figures', 'Small figures and fractions', (cp) => among('²³¹¼½¾⁄∕№', cp) || (cp >= 0x2070 && cp <= 0x209f) || (cp >= 0x2150 && cp <= 0x215f)],
  ['accented', 'Accented Latin', (cp) => (cp >= 0xc0 && cp <= 0x24f && !among('×÷ƒ', cp)) || (cp >= 0x1e00 && cp <= 0x1eff)],
  ['latin-marks', 'Latin marks', (cp) => cp >= 0x2b0 && cp <= 0x36f],
  ['arabic-marks', 'Arabic marks', (cp) => (cp >= 0x64b && cp <= 0x65f) || cp === 0x670],
  ['arabic', 'Arabic letters', (cp) => cp >= 0x600 && cp <= 0x6ff && !(cp >= 0x660 && cp <= 0x669) && !among('؋', cp)],
  ['currencies', 'Currencies', (cp) => among('$¢£¤¥ƒ؋﷼', cp) || (cp >= 0x20a0 && cp <= 0x20cf)],
  // The escapes are the micro sign, the Greek mu, Delta and Omega, and the ohm sign.
  ['mathematics', 'Mathematics', (cp) => among('+<=>¬±×÷π‰‱′″‴\u00b5\u03bc\u0394\u03a9\u2126', cp) || (cp >= 0x2200 && cp <= 0x22ff)],
  // The dotted circle stands in for a letter, so it stays with the signs.
  ['shapes', 'Shapes and keys', (cp) => among('⇥⇧', cp) || (cp >= 0x2300 && cp <= 0x23ff) || (cp >= 0x25a0 && cp <= 0x27bf && cp !== 0x25cc)],
  ['arrows', 'Arrows', (cp) => cp >= 0x2190 && cp <= 0x21ff],
  ['signs', 'Punctuation and signs', () => true],
];
// A combining mark is drawn on a carrier so it has something to sit on: the
// tatweel for Arabic, a no-break space for Latin.
const COMBINING = (cp) => (cp >= 0x300 && cp <= 0x36f) || (cp >= 0x64b && cp <= 0x65f) || cp === 0x670;
const carrier = (cp) => (cp >= 0x64b ? '\u0640' : '\u00a0');
const hex = (cp) => cp.toString(16).toUpperCase().padStart(4, '0');
const signed = (value) => (value < 0 ? `−${-value}` : String(value));

// The two scripts on one set of heights, drawn at 1 SVG unit per font unit so
// every guide sits exactly where the font puts it.
function anatomy({ id, name, heights }) {
  const { latin, arabic, width } = ANATOMY;
  // Listed from the highest down: where the teeth stand differs between families.
  const metrics = METRICS.toSorted(([a], [b]) => heights[b] - heights[a]);
  const guides = metrics.map(([metric]) => `<line class="guide guide-${metric}" x1="-80" x2="${width + 80}" y1="${-heights[metric]}" y2="${-heights[metric]}"/>`).join('');
  const legend = metrics.map(([metric, label]) => `<li class="guide-${metric}"><i aria-hidden="true"></i>${label} <b>${signed(heights[metric])}</b></li>`).join('');
  return `<figure class="font-anatomy"><svg viewBox="-120 -860 ${width + 240} 1180" role="img" aria-labelledby="${id}-anatomy"><title id="${id}-anatomy">${latin} and ${arabic} in ${esc(name)} on its guides: ${metrics.map(([metric, label]) => `${label} ${heights[metric]}`).join(', ')}.</title>${guides}<text class="anatomy-word" x="0" y="0">${latin}</text><text class="anatomy-word" lang="ar" x="${width}" y="0" text-anchor="end">${arabic}</text></svg><figcaption><ul class="anatomy-legend">${legend}</ul></figcaption></figure>`;
}

function waterfall({ name, sizes, faces }) {
  // Each Arabic run is its own isolate, so the bidi algorithm never pulls a
  // neighbouring figure or stop into the wrong script.
  const line = `Hold your bearing. ${ar('الزم سمتك')} 0123456789 ${ar('٠١٢٣٤٥٦٧٨٩')}`;
  const rows = sizes.map((px) => `<li style="--size:${px}px"><span class="waterfall-size">${px}</span><p>${line}</p></li>`).join('');
  return `<h4 class="visually-hidden">${esc(name)} waterfall</h4><div class="waterfall">${faces.map((face) => `<div style="--weight:${face.weight}"><p class="waterfall-weight">${esc(face.subfamily)} <span>${face.weight}</span></p><ol class="waterfall-rows" aria-label="${esc(`${name} ${face.subfamily}`)}">${rows}</ol></div>`).join('')}</div>`;
}

const panel = (font) =>
  `<div class="family-panel" id="family-${font.id}" data-family-panel style="${faceStyle(font.name)}"><div class="family-head"><h3>${esc(font.name)}</h3><p>${esc(font.use)} Bearing cut ${font.cut}°. Version ${esc(font.manifest.version)}.</p></div>${anatomy(font)}${waterfall(font)}</div>`;

const tab = (font, i) =>
  `<button type="button" role="tab" class="pill" id="tab-${font.id}" aria-controls="family-${font.id}" aria-selected="${i === 0}" data-face="${esc(faceStack(font.name))}">${esc(font.name)}${font.earlier ? ' <small>the earlier single family</small>' : ''}</button>`;

// Families that map the same characters share one grid.
function characterSets(families) {
  const sets = new Map();
  for (const font of families) {
    const key = font.characters.join();
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(font);
  }
  return [...sets.values()];
}

function characterGrid(characters) {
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
  const cell = (cp) => `<li data-cp="${hex(cp)}">${esc(COMBINING(cp) ? carrier(cp) + String.fromCodePoint(cp) : String.fromCodePoint(cp))}</li>`;
  const lists = [...groups.values()]
    .filter((group) => group.points.length)
    .map((group) => {
      const arabic = group.id.startsWith('arabic');
      return `<div class="glyph-group"><h4>${group.label} <span>${group.points.length}</span></h4><ol class="glyph-grid" aria-label="${group.label}"${arabic ? ' lang="ar" dir="rtl"' : ''}>${group.points.map(cell).join('')}</ol></div>`;
    })
    .join('');
  return { lists, hidden };
}

function loupe(families) {
  const example = String.fromCodePoint(0x633);
  const sets = families
    .map((font, i) => `<div data-loupe-set="family-${font.id}" style="${faceStyle(font.name)}"${i ? ' hidden' : ''}><p class="glyph-loupe-pair">${font.faces.map((face) => `<span style="--weight:${face.weight}" data-loupe-glyph>${example}</span>`).join('')}</p><p class="glyph-loupe-hint">${font.faces.map((face) => esc(face.subfamily)).join(' · ')}</p></div>`)
    .join('');
  return `<aside class="glyph-loupe" aria-hidden="true" data-glyph-loupe hidden>${sets}<p class="glyph-loupe-code" data-loupe-code>U+0633</p></aside>`;
}

function characterSet(families) {
  const sets = characterSets(families);
  return sets
    .map((shared) => {
      const [first] = shared;
      const { lists, hidden } = characterGrid(first.characters);
      const names = shared.map((font) => font.name).join(', ');
      return `<div class="character-set" style="${faceStyle(first.name)}" data-character-set><h3>${first.characters.length} characters</h3><p class="character-note">${shared.length > 1 ? `The same in ${esc(names)}` : `In ${esc(names)}`}, read from the fonts, in every weight. Point at one, or move through a group with the arrow keys, to see it up close; Enter copies it. ${first.characters.length - hidden} are drawn here. The other ${hidden} are spaces and controls such as joiners and direction marks, which have no shape to show.</p><div class="glyph-browser" data-glyph-browser><div class="glyph-groups">${lists}</div>${loupe(shared)}</div></div>`;
    })
    .join('');
}

export function familyDetails(families) {
  return section({
    id: 'families',
    className: 'font-families',
    eyebrow: 'EACH FAMILY',
    title: 'Each one up close.',
    lede: 'Heights, sizes and every character, family by family.',
    body: `<div class="family-tabs pill-row" role="tablist" aria-label="Family" data-family-tabs hidden>${families.map(tab).join('')}</div>${families.map(panel).join('')}${characterSet(families)}`,
  });
}
