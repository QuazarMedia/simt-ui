import { fileURLToPath } from 'node:url';
import { iconSvg } from '../../../simt-icons/src/index.js';
import { exportName } from '../../../web-ui/scripts/generate-icons.mjs';
import { close } from '../../../web-ui/src/icons/data/close.mjs';
import webUi from '../../../web-ui/package.json' with { type: 'json' };
import { drawing } from '../../client/icon-svg.js';
import { versionFromGradle } from '../design/native-library.js';
import { copySnippet, downGlyph, esc, glyph } from './html.js';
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
const APP_VERSION = versionFromGradle(fileURLToPath(new URL('../../../app-ui', import.meta.url)));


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
  return `<div class="icons-toolbar" data-icons-toolbar hidden><div class="simt-field"><label for="icons-search">Find an icon</label><div class="simt-field-box"><input class="simt-input" id="icons-search" type="search" placeholder="Name, such as heart" autocomplete="off" spellcheck="false" data-icons-search><button type="button" class="simt-clear" aria-label="Clear search">${glyph(close)}</button></div></div><fieldset class="simt-segmented"><legend class="visually-hidden">State</legend><span class="simt-thumb" aria-hidden="true"></span>${states}</fieldset><label class="icons-size"><span>Size <output dir="ltr" data-icons-size-value>${SIZE.initial} px</output></span><input type="range" min="${SIZE.min}" max="${SIZE.max}" value="${SIZE.initial}" data-icons-size></label></div>`;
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
  return `<dialog class="simt-dialog icons-panel" data-icons-panel aria-labelledby="icons-panel-name"><div class="simt-dialog-head"><h2 id="icons-panel-name" data-panel-name></h2><form method="dialog"><button class="simt-icon-action" aria-label="Close">${glyph(close, 20)}</button></form></div><div class="icons-stage">${slot(160)}</div><ul class="icons-sizes" aria-label="Sizes in pixels">${sizes}</ul><div class="pill-row icons-states" role="group" aria-label="State">${states}</div><dl><div><dt>Other names</dt><dd data-panel-aliases></dd></div><div><dt>Right to left</dt><dd data-panel-mirror></dd></div></dl><div class="simt-dialog-actions">${action('svg', 'Copy SVG', true)}${action('paths', 'Copy paths')}${action('download', 'Download SVG')}</div><p class="icons-said" role="status" data-panel-said></p></dialog>`;
}

function states() {
  const card = (title, pictures, text) => `<li><div class="icons-card-art">${pictures}</div><h3>${title}</h3><p>${text}</p></li>`;
  const dots = STATUS_SAMPLES.map(([name, role, meaning]) => `<span>${picture(name, { dot: role, size: 48 })}<small>${meaning}</small></span>`).join('');
  return `<section class="showcase-section" id="states" aria-labelledby="states-title"><div class="showcase-section-head"><p class="eyebrow">STATES</p><h2 id="states-title">One drawing, three states.</h2></div><ul class="icons-cards">${card('Default', picture(SAMPLE, { size: 48 }), 'The line comes round and its loose end becomes part of the icon.')}${card('Selected', picture(SAMPLE, { selected: true, size: 48 }), 'The line closes and takes the action colour with an 18% tint. The drawing stays the same.')}${card('Status', dots, 'A dot, only for unread, live or online. Say the same in text, because the dot alone says nothing to a screen reader.')}</ul></section>`;
}

/** The snippets of the "Use it" section: the same icon, taken from each library. */
export function snippets() {
  const resource = `simt_${SAMPLE.replaceAll('-', '_')}`;
  const web = exportName(SAMPLE);
  const vector = web[0].toUpperCase() + web.slice(1);
  const compose = `// implementation("app.simt:app-icons:${APP_VERSION}"), already part of app-ui
import app.simt.ui.icons.SimtIcons

Icon(SimtIcons.${vector}, "Notifications")
Icon(SimtIcons.Selected.${vector}, "Notifications, on")`;
  const react = `// npm install @simt-dev/web-ui@${webUi.version}
import { ${web} } from '@simt-dev/web-ui/icons';
import { SimtIcon } from '@simt-dev/web-ui/icons/react';
import '@simt-dev/web-ui/icons.css';

export const Notifications = ({ on }) => <SimtIcon icon={${web}} selected={on} title="Notifications" />;`;
  const plain = `import { ${web}, iconElement, iconSvg } from '@simt-dev/web-ui/icons';
import '@simt-dev/web-ui/icons.css';

// A static page, at build time
const button = \`<button type="button" aria-label="Notifications">\${iconSvg(${web})}</button>\`;

// A page without a framework
document.querySelector('button').append(iconElement(document, ${web}));`;
  const android = `<!-- A shortcut, a menu item or a widget layout -->
<item android:icon="@drawable/${resource}" android:title="Notifications" />

// In Kotlin, where only a resource id will do
Icon.createWithResource(context, app.simt.ui.icons.R.drawable.${resource})`;
  return [
    ['Compose', 'An <code>ImageVector</code> from <code>app-icons</code>, for Android and iOS.', compose],
    ['React', '<code>SimtIcon</code> draws any icon of the set, and a bundle holds only the ones it imports.', react],
    ['Static page or no framework', 'The markup of an icon, or its element.', plain],
    ['Android resources', 'A drawable for each icon; resource shrinking removes the unused ones.', android],
  ];
}

function use(set) {
  const steps = snippets()
    .map(([title, text, code]) => `<li><h3>${title}</h3><p>${text}</p>${copySnippet(code, `${title} snippet`)}</li>`)
    .join('');
  return `<section class="showcase-section" id="use" aria-labelledby="use-title"><div class="showcase-section-head"><p class="eyebrow">USE IT</p><h2 id="use-title">One set, a library for each platform.</h2><p>Take an icon from the library; nothing is copied by hand. Anywhere else, take its SVG or the JSON.</p></div><ul class="icons-use">${steps}</ul><p class="icons-license">SIMT Icons ${esc(set.version)} is licensed under Apache-2.0. <a href="${ICONS_ZIP}" download>Download all icons</a></p></section>`;
}

/** The page body: everything under the site header. */
export function iconsPageBody(set = iconSet()) {
  const { line, tint } = set.data;
  return `<main id="main-content" class="icons-page" data-icons-page data-json="${ICONS_JSON}" style="--icon-line:${line.regular};--icon-line-small:${line.small};--icon-tint:${tint}"><div class="breadcrumb"><a href="/">Design</a><span aria-hidden="true">/</span><span>Icons</span></div>${hero(set)}${list(set)}${states()}${use(set)}${panel(set)}</main>`;
}
