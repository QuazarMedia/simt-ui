import { iconSvg } from '../../../simt-icons/src/index.js';
import { drawing } from '../../client/icon-svg.js';
import { copySnippet, downGlyph, esc } from './html.js';
import { ICONS_JSON, ICONS_ZIP, iconSet } from './icon-files.js';

/**
 * The Icons page at /icons: every SIMT icon in one alphabetical list, a panel
 * for one icon, the three states and the ways to use them. Every drawing, number
 * and snippet comes from the simt-icons package.
 */

// The icons the page explains itself with: name, the role its dot takes and what
// the dot then means. The first one also shows the drawing style, since its line
// turns inward to become the clapper.
const STATUS_SAMPLES = [
  ['bell', 'social', 'unread'],
  ['signal', 'live', 'live'],
  ['user', 'success', 'online'],
];
const [SAMPLE, SAMPLE_ROLE, SAMPLE_MEANING] = STATUS_SAMPLES[0];
const HERO_SIZE = 72;
const TOOLBAR_STATES = [
  ['rest', 'Default'],
  ['selected', 'Selected'],
  ['status', 'With status'],
];
const SIZE = { min: 16, max: 48, initial: 24 };
const PANEL_SIZES = [16, 20, 24, 32, 48];

const closeGlyph = '<svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/** A named icon from the package, sized by the page's CSS. */
const picture = (name, { selected = false, dot = null, size = 24 } = {}) =>
  `<span class="icons-picture${selected ? ' is-selected' : ''}${dot ? ` dot-${dot}` : ''}">${iconSvg(name, { selected, size, status: dot ? 'currentColor' : null })}</span>`;

const normalise = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

// What a search matches besides the name: the names the apps use today that the
// name does not already contain.
function searchable({ name, aliases }) {
  const own = normalise(name);
  return aliases.map(normalise).filter((alias) => !own.includes(alias)).join(' ');
}

function tile(entry) {
  const also = searchable(entry);
  return `<li${also ? ` data-a="${esc(also)}"` : ''}${entry.mirror ? ' data-mirror' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${drawing(entry.rest)}</svg>${entry.name}</li>`;
}

function hero({ data, archiveBytes }) {
  const figure = [
    ['At rest', {}],
    ['Selected', { selected: true }],
    [SAMPLE_MEANING[0].toUpperCase() + SAMPLE_MEANING.slice(1), { dot: SAMPLE_ROLE }],
  ]
    .map(([word, options]) => `<li>${picture(SAMPLE, { ...options, size: HERO_SIZE })}<span>${word}</span></li>`)
    .join('');
  return `<section class="icons-hero"><div><p class="eyebrow">${data.icons.length} ICONS · ${data.grid} UNIT GRID · ${data.line.regular} UNIT LINE</p><h1>Icons</h1><p class="hero-lede">One light line that comes round, never quite closes, and turns inward to become the icon.</p><div class="hero-actions simt-craft"><a class="simt-action simt-action--primary simt-action--large" href="${ICONS_ZIP}" download><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Download all</span>${downGlyph}</a><a class="simt-action simt-action--secondary simt-action--large" href="${ICONS_JSON}"><span class="simt-label">Get the JSON</span></a></div><p class="icons-note">ZIP · ${Math.round(archiveBytes / 1024)} KB · Apache-2.0</p></div><figure aria-label="One icon in its three states"><ul>${figure}</ul></figure></section>`;
}

function toolbar() {
  const states = TOOLBAR_STATES.map(
    ([value, label], index) => `<label><input type="radio" name="icons-state" value="${value}"${index ? '' : ' checked'}>${label}</label>`,
  ).join('');
  return `<div class="icons-toolbar" data-icons-toolbar hidden><div class="simt-field"><label for="icons-search">Find an icon</label><div class="simt-field-box"><input class="simt-input" id="icons-search" type="search" placeholder="Name, such as heart" autocomplete="off" spellcheck="false" data-icons-search><button type="button" class="simt-clear" aria-label="Clear search">${closeGlyph}</button></div></div><fieldset class="simt-segmented"><legend class="visually-hidden">State</legend><span class="simt-thumb" aria-hidden="true"></span>${states}</fieldset><label class="icons-size"><span>Size <output dir="ltr" data-icons-size-value>${SIZE.initial} px</output></span><input type="range" min="${SIZE.min}" max="${SIZE.max}" value="${SIZE.initial}" data-icons-size></label></div>`;
}

function list({ data }) {
  return `<section class="icons-all" id="all" aria-labelledby="all-title"><h2 class="visually-hidden" id="all-title">All icons</h2>${toolbar()}<p class="icons-count" role="status" data-icons-count>${data.icons.length} icons</p><ul class="icons-list" data-icons-list data-small-below="${data.line.smallBelow}">${data.icons.map(tile).join('')}</ul><div class="simt-empty" data-icons-empty hidden><p>No icon matches that search.</p><button type="button" class="simt-action simt-action--secondary" data-icons-reset><span class="simt-label">Clear the search</span></button></div></section>`;
}

function panel({ data }) {
  const slot = (size, className = '') =>
    `<svg${className} viewBox="0 0 ${data.grid} ${data.grid}" width="${size}" height="${size}" aria-hidden="true" data-panel-drawing></svg>`;
  const sizes = PANEL_SIZES.map((size) => `<li>${slot(size, size < data.line.smallBelow ? ' class="is-small"' : '')}<span>${size}</span></li>`).join('');
  const states = TOOLBAR_STATES.map(
    ([value, label]) => `<button type="button" class="pill" data-panel-state="${value}" aria-pressed="false"><svg viewBox="0 0 ${data.grid} ${data.grid}" width="24" height="24" aria-hidden="true"></svg>${label}</button>`,
  ).join('');
  const action = (name, label, primary) =>
    `<button type="button" class="simt-action simt-action--${primary ? 'primary' : 'secondary'}" data-panel-action="${name}"><span class="simt-label">${label}</span></button>`;
  return `<dialog class="simt-dialog icons-panel" data-icons-panel aria-labelledby="icons-panel-name"><div class="simt-dialog-head"><h2 id="icons-panel-name" data-panel-name></h2><form method="dialog"><button class="simt-icon-action" aria-label="Close">${closeGlyph}</button></form></div><div class="icons-stage">${slot(160)}</div><ul class="icons-sizes" aria-label="Sizes in pixels">${sizes}</ul><div class="pill-row icons-states" role="group" aria-label="State">${states}</div><dl><div><dt>Other names</dt><dd data-panel-aliases></dd></div><div><dt>Right to left</dt><dd data-panel-mirror></dd></div></dl><div class="simt-dialog-actions">${action('svg', 'Copy SVG', true)}${action('paths', 'Copy paths')}${action('download', 'Download SVG')}</div><p class="icons-said" role="status" data-panel-said></p></dialog>`;
}

function states() {
  const card = (title, pictures, text) => `<li><div class="icons-card-art">${pictures}</div><h3>${title}</h3><p>${text}</p></li>`;
  const dots = STATUS_SAMPLES.map(([name, role, meaning]) => `<span>${picture(name, { dot: role, size: 48 })}<small>${meaning}</small></span>`).join('');
  return `<section class="showcase-section" id="states" aria-labelledby="states-title"><div class="showcase-section-head"><p class="eyebrow">STATES</p><h2 id="states-title">One drawing, three states.</h2></div><ul class="icons-cards">${card('Default', picture(SAMPLE, { size: 48 }), 'The line comes round and its loose end becomes part of the icon.')}${card('Selected', picture(SAMPLE, { selected: true, size: 48 }), 'The line closes and takes the action colour with an 18% tint. The drawing stays the same.')}${card('Status', dots, 'A dot, only for unread, live or online. Say the same in text, because the dot alone says nothing to a screen reader.')}</ul></section>`;
}

const pascal = (name) => name.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('');

/** The snippets of the "Use it" section, written from the published data. */
export function snippets({ data, jsonUrl }) {
  const { grid, line, tint, status } = data;
  const sample = data.icons.find((entry) => entry.name === SAMPLE);
  const svg = iconSvg(SAMPLE).replaceAll('><', '>\n<');
  const react = `import set from './icons.json';

const icons = new Map(set.icons.map((icon) => [icon.name, icon]));

export function Icon({ name, state = 'rest', size = ${grid} }) {
  const { paths, fills, dots } = icons.get(name)[state];
  return (
    <svg viewBox="0 0 ${grid} ${grid}" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth={size < ${line.smallBelow} ? ${line.small} : ${line.regular}} strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      {fills.map((d) => <path key={d} d={d} fill="currentColor" fillOpacity={${tint}} stroke="none" />)}
      {paths.map((d) => <path key={d} d={d} />)}
      {dots.map((d) => <path key={d} d={d} fill="currentColor" stroke="none" />)}
      {state.startsWith('status') && (
        <circle cx={${status.cx}} cy={${status.cy}} r={${status.r}} fill="currentColor" stroke="none" />
      )}
    </svg>
  );
}`;
  const compose = `val ${pascal(sample.name)}: ImageVector = ImageVector.Builder(
    name = "${sample.name}",
    defaultWidth = ${grid}.dp, defaultHeight = ${grid}.dp,
    viewportWidth = ${grid}f, viewportHeight = ${grid}f,
).apply {
    listOf(
${sample.rest.paths.map((d) => `        "${d}",`).join('\n')}
    ).forEach { data ->
        addPath(
            pathData = addPathNodes(data),
            stroke = SolidColor(Color.Black), strokeLineWidth = ${line.regular}f,
            strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
        )
    }
}.build()`;
  const json = `const set = await fetch('${jsonUrl}').then((response) => response.json());`;
  return [
    ['Plain SVG', 'Paste it where you need it. It takes the text colour.', svg],
    ['React', 'One component for every icon and state. <code>fills</code> is the selected tint and <code>dots</code> are solid.', react],
    ['Compose', 'An <code>ImageVector</code> from the path data. <code>Icon</code> tints it.', compose],
    ['JSON', 'Every icon and state, readable from any origin.', json],
  ];
}

function use(set) {
  const steps = snippets(set)
    .map(([title, text, code]) => `<li><h3>${title}</h3><p>${text}</p>${copySnippet(code, `${title} snippet`)}</li>`)
    .join('');
  return `<section class="showcase-section" id="use" aria-labelledby="use-title"><div class="showcase-section-head"><p class="eyebrow">USE IT</p><h2 id="use-title">Plain path data, anywhere.</h2><p>No font, no sprite and no library. Each state is a list of paths.</p></div><ul class="icons-use">${steps}</ul><p class="icons-license">SIMT Icons ${esc(set.version)} is licensed under Apache-2.0. <a href="${ICONS_ZIP}" download>Download all icons</a></p></section>`;
}

/** The page body: everything under the site header. */
export function iconsPageBody(set = iconSet()) {
  const { line, tint } = set.data;
  return `<main id="main-content" class="icons-page" data-icons-page data-json="${ICONS_JSON}" style="--icon-line:${line.regular};--icon-line-small:${line.small};--icon-tint:${tint}"><div class="breadcrumb"><a href="/">Design</a><span aria-hidden="true">/</span><span>Icons</span></div>${hero(set)}${list(set)}${states()}${use(set)}${panel(set)}</main>`;
}
