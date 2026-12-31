// Live specimens (SIMT Design 2.5.0, plan 0004): the crafted components as real
// markup, styled by web-ui's own component sheets (web-ui/src/components/).
//
// Each specimen is one function of a state. Called with no state it is the live
// specimen a reader can hover, press, focus and select; called with a state it
// is the same markup frozen in that state, through data-state on the element the
// state belongs to, so the frozen picture and the live answer share one rule in
// the stylesheet and can never disagree. Content is invented and illustrative
// (C21). Ids are scoped to the specimen, so every state on a page is unique.

import { renderBearing } from '../../../web-ui/src/components/bearing.mjs';
import { renderTicker } from '../../../web-ui/src/components/readings.mjs';
import { renderSelect } from '../../../web-ui/src/select.mjs';
import { arrowRight } from '../../../web-ui/src/icons/data/arrow-right.mjs';
import { check } from '../../../web-ui/src/icons/data/check.mjs';
import { chevronRight } from '../../../web-ui/src/icons/data/chevron-right.mjs';
import { close } from '../../../web-ui/src/icons/data/close.mjs';
import { cloudOff } from '../../../web-ui/src/icons/data/cloud-off.mjs';
import { compass } from '../../../web-ui/src/icons/data/compass.mjs';
import { grip } from '../../../web-ui/src/icons/data/grip.mjs';
import { home } from '../../../web-ui/src/icons/data/home.mjs';
import { info } from '../../../web-ui/src/icons/data/info.mjs';
import { map } from '../../../web-ui/src/icons/data/map.mjs';
import { plus } from '../../../web-ui/src/icons/data/plus.mjs';
import { search } from '../../../web-ui/src/icons/data/search.mjs';
import { share } from '../../../web-ui/src/icons/data/share.mjs';
import { star } from '../../../web-ui/src/icons/data/star.mjs';
import { trash } from '../../../web-ui/src/icons/data/trash.mjs';
import { user } from '../../../web-ui/src/icons/data/user.mjs';
import { warning } from '../../../web-ui/src/icons/data/warning.mjs';
import { iconSvg } from '../../../web-ui/src/icons/svg.mjs';

const GLYPHS = {
  arrow: arrowRight,
  plus,
  trash,
  star,
  check,
  close,
  alert: warning,
  search,
  compass,
  map,
  home,
  user,
  chevron: chevronRight,
  info,
  offline: cloudOff,
  share,
  grip,
};

export const icon = (name, className = 'simt-glyph', options = {}) => iconSvg(GLYPHS[name], { size: 18, className, ...options });
// Both drawings, for a control whose icon follows whether it is chosen.
const selectable = (name) => `${icon(name, 'simt-glyph simt-icon--rest', { size: 20 })}${icon(name, 'simt-glyph simt-icon--selected', { size: 20, selected: true })}`;

// The state a frozen picture names, on the element that state belongs to.
const at = (state, when = true) => (state && state !== 'default' && when ? ` data-state="${state}"` : '');
const orbit = '<span class="simt-orbit" aria-hidden="true"></span>';
const sheen = '<span class="simt-sheen" aria-hidden="true"></span>';
const lantern = '<span class="simt-lantern" aria-hidden="true"></span>';
const status = (text) => `<p class="gallery-status" role="status" data-demo-status>${text}</p>`;

// An action in any of its states: the label and its marks change only where the
// state is a result a reader must be told about (C16).
function action(state, { variant, label, glyph, lead, results = {}, demo = '' }) {
  const result = results[state];
  const marks = result ? icon(result.mark, 'simt-status') : lead ? icon(lead) : '';
  const trailing = result || !glyph ? '' : icon(glyph);
  const disabled = state === 'disabled' ? ' disabled' : '';
  const busy = state === 'pending' ? ' aria-busy="true"' : '';
  return `<button type="button" class="simt-action simt-action--${variant}"${at(state)}${disabled}${busy}${demo}>${variant === 'primary' ? sheen : ''}${marks}<span class="simt-label">${result?.label ?? label}</span>${trailing}${orbit}</button>`;
}

const SEND = {
  variant: 'primary',
  label: 'Send report',
  glyph: 'arrow',
  results: { error: { mark: 'alert', label: 'Not sent · Retry' }, confirmed: { mark: 'check', label: 'Report sent' } },
};
const DELETE = {
  variant: 'danger',
  label: 'Delete route',
  lead: 'trash',
  results: { error: { mark: 'alert', label: 'Not deleted · Retry' }, confirmed: { mark: 'check', label: 'Route deleted' } },
};

function chips(state, uid) {
  const names = ['Trails', 'Peaks', 'Lakes', 'Huts'];
  const on = state === 'selected' ? [0, 1] : [1];
  return `<div class="gallery-row" role="group" aria-label="Show on map">${names
    .map((name, index) => {
      const pressed = on.includes(index);
      const mine = index === 0 ? at(state, state !== 'selected') : '';
      const disabled = state === 'disabled' && index === 0 ? ' disabled' : '';
      return `<button type="button" class="simt-chip" aria-pressed="${pressed}"${mine}${disabled}><span class="simt-chip-mark" aria-hidden="true">${icon('check', '', { size: 16 })}</span>${name}</button>`;
    })
    .join('')}</div>`;
}

function segmented(state, uid) {
  const options = ['Metric', 'Imperial', 'Nautical'];
  const checked = state === 'selected' ? 1 : 0;
  return `<fieldset class="simt-segmented"${at(state, state !== 'selected')}>
    <legend class="visually-hidden">Units</legend><span class="simt-thumb" aria-hidden="true"></span>${options
      .map(
        (name, index) =>
          `<label><input type="radio" name="${uid}" value="${name.toLowerCase()}"${index === checked ? ' checked' : ''}${state === 'disabled' ? ' disabled' : ''}>${name}</label>`,
      )
      .join('')}</fieldset>`;
}

// The selects are web-ui's own, markup, styles and behaviour: a frozen state
// is its render function's picture, and the live one is a native select it draws
// over. A name, a line about it and the group it belongs to.
const PLACES = [
  ['Trails', 'Marked and maintained', 'On foot'],
  ['Peaks', 'Above 1 500 m', 'On foot'],
  ['Ridges', '', 'On foot'],
  ['Lakes', 'Swimming allowed', 'Water'],
  ['Springs', 'Drinkable', 'Water'],
  ['Waterfalls', '', 'Water'],
  ['Huts', 'Open tonight', 'Shelter'],
  ['Campsites', '', 'Shelter'],
  ['Bivouacs', 'Closed for the season', 'Shelter'],
].map(([label, description, group]) => ({ label, description, group, disabled: label === 'Bivouacs' }));
function multiSelect(state, uid) {
  const groups = [...new Set(PLACES.map(({ group }) => group))];
  if (!state)
    return `<div class="gallery-column"><label for="${uid}-places">Show on the map</label><select id="${uid}-places" name="places" multiple data-simt-select data-placeholder="Search places">${groups
      .map(
        (group) =>
          `<optgroup label="${group}">${PLACES.filter((place) => place.group === group)
            .map(({ label, description, disabled }) => `<option${description ? ` data-description="${description}"` : ''}${['Trails', 'Lakes'].includes(label) ? ' selected' : ''}${disabled ? ' disabled' : ''}>${label}</option>`)
            .join('')}</optgroup>`,
      )
      .join('')}</select></div>`;
  const chosen = { default: [], pending: [], selected: [0, 1, 3], disabled: [0] }[state] ?? [0, 3];
  const open = state === 'selected';
  const drawn = renderSelect({
    id: `${uid}-places`,
    options: open ? PLACES.slice(0, 4) : PLACES,
    chosen,
    inline: open,
    search: true,
    labelledby: `${uid}-label`,
    state: ['hover', 'pressed', 'focus'].includes(state) ? state : undefined,
    disabled: state === 'disabled',
    invalid: state === 'error',
    pending: state === 'pending',
    messages: { placeholder: state === 'pending' ? 'Finding places…' : 'Search places' },
  });
  return `<div class="gallery-column${state === 'error' ? ' simt-field' : ''}"><span id="${uid}-label">Show on the map</span>${drawn}${state === 'error' ? `<p class="simt-hint">${icon('alert', 'simt-status')}Lakes are not on this map. Remove them to continue.</p>` : ''}</div>`;
}

const MAPS = [
  ['Topographic', 'Contours and trails'],
  ['Satellite', 'Photographs from above'],
  ['Nautical', 'Depths and buoys'],
  ['Night', 'Not available offline'],
].map(([label, description]) => ({ label, description, disabled: label === 'Night' }));
function singleSelect(state, uid) {
  if (!state)
    return `<div class="gallery-column"><label for="${uid}-map">Map style</label><select id="${uid}-map" name="map" data-simt-select data-placeholder="Choose a style">${MAPS.map(({ label, description, disabled }, index) => `<option data-description="${description}"${index === 0 ? ' selected' : ''}${disabled ? ' disabled' : ''}>${label}</option>`).join('')}</select></div>`;
  const drawn = renderSelect({
    id: `${uid}-map`,
    multiple: false,
    options: MAPS,
    chosen: { default: [], pending: [], selected: [1] }[state] ?? [0],
    inline: state === 'selected',
    labelledby: `${uid}-label`,
    state: ['hover', 'pressed', 'focus'].includes(state) ? state : undefined,
    disabled: state === 'disabled',
    invalid: state === 'error',
    pending: state === 'pending',
    messages: { placeholder: state === 'pending' ? 'Finding styles…' : 'Choose a style' },
  });
  return `<div class="gallery-column${state === 'error' ? ' simt-field' : ''}"><span id="${uid}-label">Map style</span>${drawn}${state === 'error' ? `<p class="simt-hint">${icon('alert', 'simt-status')}This style is not saved on this device.</p>` : ''}</div>`;
}

// The shutter: a hexagon and its six seams, drawn once for off and once for on.
const SHUTTER = '<path class="simt-shutter" d="M7.8 0 3.9 6.75H-3.9L-7.8 0-3.9-6.75H3.9ZM3.9 6.75l-45 78M-3.9 6.75h-90M-7.8 0l-45-78M-3.9-6.75l45-78M3.9-6.75h90M7.8 0l45 78"/>';

function toggle(state, uid, label = 'Offline maps') {
  const on = state === 'selected';
  return `<label class="simt-switch"${at(state, !on)}><input type="checkbox" role="switch"${on ? ' checked' : ''}${state === 'disabled' ? ' disabled' : ''}>
    <span class="simt-switch-track" aria-hidden="true"><span class="simt-switch-fill"></span><span class="simt-thumb"><svg viewBox="-12 -12 24 24">${SHUTTER}${SHUTTER}</svg></span></span>
    <span>${label}</span><span class="simt-switch-state" aria-hidden="true"><span data-off>Off</span><span data-on>On</span></span></label>`;
}

const FIELD_HINTS = {
  default: 'A place, a peak or a hut.',
  pending: 'Finding places…',
  error: 'No place called “Ridgeway Lake”. Check the spelling.',
  stale: 'Suggestions from 2 h ago · they refresh when you are online.',
  disabled: 'Search opens once the map has loaded.',
};
function field(state, uid) {
  const hint = FIELD_HINTS[state] ?? FIELD_HINTS.default;
  const value = state === 'error' ? 'Ridgeway Lake' : state === 'default' || !state ? '' : 'Ridge hut';
  return `<div class="simt-field"${at(state)}><label for="${uid}-input">Destination</label>
    <div class="simt-field-box">${icon('search', 'simt-glyph simt-field-glyph')}<input class="simt-input" id="${uid}-input" type="search" placeholder="Search places" value="${value}" aria-describedby="${uid}-hint"${state === 'error' ? ' aria-invalid="true"' : ''}${state === 'disabled' ? ' disabled' : ''}>${orbit}
    <button type="button" class="simt-clear" aria-label="Clear destination">${icon('close')}</button></div>
    <p class="simt-hint" id="${uid}-hint">${state === 'error' ? icon('alert', 'simt-status') : ''}${hint}</p></div>`;
}

const ROUTES = [
  ['RT', 'Ridge trail', '4.2 km · saved yesterday', '1 h 10'],
  ['LK', 'Lake circuit', '7.8 km · saved Monday', '2 h 05'],
  ['SH', 'Summit hut', '3.1 km · shared by Noor', '55 min'],
];
function rows(state, uid, count = 2) {
  return `<ul class="simt-list">${ROUTES.slice(0, count)
    .map(([initials, title, meta, reading], index) => {
      const mine = index === 0 ? state : null;
      const current = mine === 'selected' ? ' aria-current="true"' : '';
      const age = mine === 'stale' ? '<span class="simt-age">2 h old</span>' : '';
      return `<li><a class="simt-row" href="#recordRow"${at(mine, mine !== 'selected')}${current}>${lantern}<span class="simt-avatar" aria-hidden="true">${initials}</span><span class="simt-row-main"><strong>${title}</strong><span>${meta}</span></span><span class="simt-row-reading">${reading}${age}</span>${icon('chevron')}</a></li>`;
    })
    .join('')}</ul>`;
}

const REORDER_NOTES = { pending: 'Saving the new order…', error: 'Order not saved · Retry' };
function reorder(state, uid) {
  return `<ul class="simt-list" aria-label="Stops, in order">${ROUTES.map(([initials, title, meta, reading], index) => {
    const mine = index === 0 ? state : null;
    const note = REORDER_NOTES[mine];
    const current = mine === 'selected' ? ' aria-current="true"' : '';
    const age = mine === 'stale' ? '<span class="simt-age">2 h old</span>' : '';
    return `<li class="simt-row simt-row--reorder"${at(mine, mine !== 'selected')}${current}>${lantern}<button type="button" class="simt-grip" aria-label="Move ${title}; use the arrow keys">${icon('grip')}</button><span class="simt-avatar" aria-hidden="true">${initials}</span><span class="simt-row-main"><strong>${title}</strong><span>${note ? `${mine === 'pending' ? orbit : icon('alert', 'simt-status')}${note}` : meta}</span></span><span class="simt-row-reading">${reading}${age}</span></li>`;
  }).join('')}</ul>`;
}

const TABS = [
  ['Overview', 'Ridge trail climbs 640 m over 4.2 km to the hut, with water at the halfway spring.'],
  ['Elevation', 'The steepest stretch is the last kilometre: 18% for ten minutes, then level ground.'],
  ['Weather', 'Clear until 16:00, then wind from the west at 30 km/h on the ridge.'],
];
function tabs(state, uid) {
  const chosen = state === 'selected' ? 1 : 0;
  return `<div class="simt-tabs"><div class="simt-tablist" role="tablist" aria-label="Route details"${at(state, state !== 'selected')}>${TABS.map(
    ([name], index) =>
      `<button type="button" role="tab" id="${uid}-tab-${index}" aria-controls="${uid}-panel-${index}" aria-selected="${index === chosen}"${index === chosen ? '' : ' tabindex="-1"'}>${name}</button>`,
  ).join('')}<span class="simt-thumb" aria-hidden="true"></span></div>
    ${TABS.map(([, text], index) => `<div class="simt-tabpanel" role="tabpanel" id="${uid}-panel-${index}" aria-labelledby="${uid}-tab-${index}" tabindex="0"${index === chosen ? '' : ' hidden'}>${text}</div>`).join('')}</div>`;
}

const QUESTIONS = [
  ['How far can I see from the ridge?', 'On a clear day about 140 km: the horizon ribbon marks every named peak inside it.'],
  ['Does the route work offline?', 'Yes. A saved route keeps its map, its stops and its last forecast on the device.'],
];
function disclosure(state, uid, live) {
  return (live ? QUESTIONS : QUESTIONS.slice(0, 1))
    .map(
      ([question, answer], index) =>
        `<details class="simt-disclosure"${index === 0 ? at(state, state !== 'selected') : ''}${index === 0 && state === 'selected' ? ' open' : ''}><summary>${question}<span class="simt-disclosure-glyph" aria-hidden="true">${icon('plus', '', { size: 16 })}</span></summary><div class="simt-disclosure-panel"><p>${answer}</p></div></details>`,
    )
    .join('');
}

const PALETTE_RESULTS = ['Primary action', 'Craft: depth, light and touch', 'gradient.sheen'];
function palette(state, uid) {
  const chosen = state === 'selected' ? 1 : 0;
  const message = {
    pending: `<li class="simt-palette-note">${orbit}Searching the rules…</li>`,
    error: `<li class="simt-palette-note">${icon('alert', 'simt-status')}Search could not load · Retry</li>`,
    offline: `<li class="simt-palette-note">${icon('offline', 'simt-status')}Offline · searching what is saved</li>`,
  }[state];
  return `<div class="simt-palette simt-material--frost"${at(state)}><div class="simt-field-box">${icon('search', 'simt-glyph simt-field-glyph')}<input class="simt-input" type="search" role="combobox" aria-expanded="true" aria-controls="${uid}-list" aria-label="Search the specification" placeholder="Search rules, tokens, components" value="${state === 'default' || !state ? '' : 'craft'}"><kbd>Esc</kbd></div>
    <ul role="listbox" id="${uid}-list" aria-label="Results">${message ?? ''}${PALETTE_RESULTS.map(
      (name, index) => `<li role="option" aria-selected="${index === chosen}">${name}<kbd>${index === chosen ? '↵' : `⌘${index + 1}`}</kbd></li>`,
    ).join('')}</ul></div>`;
}

const NOTES = {
  sheet: {
    default: ['Route options', 'Download, share or rename this route.'],
    pending: ['Downloading Ridge trail', '12 of 48 map tiles · keep the app open.'],
    error: ['Download stopped', 'The connection dropped at 12 of 48 tiles.'],
    offline: ['You are offline', 'Changes here sync when you are back online.'],
  },
  banner: {
    default: ['Wind warning on the ridge', 'Gusts of 60 km/h after 16:00. Plan to be down by then.', 'info'],
    pending: ['Checking conditions', 'Fetching the latest forecast for Ridge trail.', 'info'],
    error: ['Conditions could not load', 'The forecast service did not answer.', 'alert'],
    stale: ['Conditions from 2 h ago', 'Refresh before you set out.', 'info'],
    offline: ['You are offline', 'Saved maps and routes still work.', 'offline'],
  },
  toast: {
    default: ['Route shared with Noor', 'Undo'],
    pending: ['Saving route…', null],
    confirmed: ['Route saved', 'Undo'],
    error: ['Route not saved', 'Retry'],
  },
};

function sheet(state) {
  const [title, body] = NOTES.sheet[state] ?? NOTES.sheet.default;
  const busy = state === 'pending' ? 'pending' : state === 'error' ? 'error' : null;
  return `<div class="simt-sheet"${at(state, state === 'pressed')}><h4>${title}</h4><p>${body}</p>
    ${state === 'error' ? `<p class="simt-inline-error">${icon('alert', 'simt-status')}Download stopped at 12 of 48 tiles.</p>` : ''}
    <div class="simt-dialog-actions">${action(null, { variant: 'secondary', label: 'Close' })}${action(busy, { ...SEND, label: state === 'error' ? 'Resume download' : 'Download', results: {} })}</div></div>`;
}

function dialog(state, uid) {
  const confirm = action(state === 'confirmed' ? null : state, { ...DELETE, lead: null, results: { error: DELETE.results.error } });
  const body =
    state === 'confirmed'
      ? `<p class="simt-complete" data-state="confirmed"><span class="simt-complete-mark" aria-hidden="true">${icon('check', '', { size: 22 })}</span>Ridge trail deleted. It stays in Recently deleted for 30 days.</p>`
      : '<p>Ridge trail and its three saved stops leave this device and every device you sync.</p>';
  return `<div class="simt-dialog" role="dialog" aria-labelledby="${uid}-title"><div class="simt-dialog-head"><h4 id="${uid}-title">Delete Ridge trail?</h4><button type="button" class="simt-icon-action" aria-label="Close">${icon('close', 'simt-glyph', { size: 20 })}</button></div>${body}
    <div class="simt-dialog-actions">${action(null, { variant: 'secondary', label: 'Keep it' })}${state === 'confirmed' ? '' : confirm}</div></div>`;
}

function note(kind, state, extra = '') {
  const [title, body, mark] = NOTES[kind][state] ?? NOTES[kind].default;
  return `<div class="simt-${kind}${kind === 'toast' ? ' simt-material--glass' : ''}" role="status"${at(state)}${extra}><span class="simt-note-icon" aria-hidden="true">${state === 'pending' ? orbit : icon(mark ?? (state === 'error' ? 'alert' : 'check'), '')}</span><span class="simt-note-text"><strong>${title}</strong>${kind === 'banner' ? `<span>${body}</span>` : ''}</span>${kind === 'toast' ? (body ? action(null, { variant: 'secondary', label: body }) : '') : action(null, { variant: 'secondary', label: state === 'error' ? 'Retry' : state === 'stale' ? 'Refresh' : 'View' })}</div>`;
}

// The steps of one task: the ones before the current one are done.
const STEPS = ['Idea', 'Moment', 'Place', 'Review'];
function spine(state, uid) {
  const current = 2;
  const note = { pending: `${orbit}Checking the place…`, offline: `${icon('offline', 'simt-status')}Offline · your draft is saved here` }[state];
  const own = ['pressed', 'selected'].includes(state);
  return `<nav class="simt-spine" aria-label="Plan a trip"${at(state, !own)}><ol>${STEPS.map(
    (name, index) =>
      `<li${index === current ? ' aria-current="step"' : ''}><button type="button" class="simt-spine-step"${index === 1 && own ? at(state) : ''}><span class="simt-spine-mark" aria-hidden="true"></span><span class="simt-spine-label">${name}</span></button></li>`,
  ).join('')}</ol>${note ? `<p class="simt-spine-note">${note}</p>` : ''}</nav>`;
}

const RIBBON = {
  default: ['1.8 of 2.9 km · 24 min left', 62],
  pending: ['Finding your place…', null],
  stale: ['1.8 of 2.9 km · 2 h ago', 62],
  offline: ['1.8 of 2.9 km · offline, last known', 62],
};
function ribbon(state, uid) {
  const [words, value] = RIBBON[state] ?? RIBBON.default;
  return `<div class="simt-ribbon"${at(state)}${value === null ? '' : ` style="--progress:${value / 100}"`}><p class="simt-ribbon-title" id="${uid}-title">To Ridge hut</p><p class="simt-ribbon-elapsed">${words}</p><div class="simt-ribbon-track" role="progressbar" aria-labelledby="${uid}-title" aria-valuemin="0" aria-valuemax="100"${value === null ? '' : ` aria-valuenow="${value}"`} aria-valuetext="${words}"><span class="simt-ribbon-line"></span><span class="simt-ribbon-stop" style="--at:.35"></span><span class="simt-ribbon-stop" style="--at:.8"></span><span class="simt-ribbon-sun"></span></div></div>`;
}

function bearing(state, uid) {
  if (!state) return `<div class="gallery-column"><label for="${uid}-heading">Heading to Ridge hut</label><input id="${uid}-heading" type="range" min="0" max="359" value="42" data-target="78" data-simt-bearing></div>`;
  const messages = { stale: { delta: () => 'Heading from 2 min ago' }, offline: { delta: () => 'Offline, last known' } }[state];
  return renderBearing({ heading: state === 'selected' ? 78 : 42, target: 78, state: state === 'default' ? undefined : state, messages });
}

const SIGNALS = ['Deep Space', 'Daylight', 'Glass', 'Frost', 'Springs', 'Lantern', 'Sheen', 'Horizon', 'Aurora', 'Instruments'];

/** Every live specimen, by component id. */
export const LIVE_SPECIMENS = {
  primaryAction: (state) =>
    `<div class="gallery-row">${action(state, { ...SEND, demo: state ? '' : ' data-demo-cycle' })}</div>${state ? '' : status('Press to send: pending, then confirmed.')}`,
  secondaryAction: (state) => action(state, { variant: 'secondary', label: 'View route', glyph: 'arrow' }),
  destructiveAction: (state) => action(state, DELETE),
  iconAction: (state) =>
    `<div class="gallery-row"><button type="button" class="simt-icon-action" aria-label="Save to favourites" aria-pressed="${state === 'selected'}"${at(state, state !== 'selected')}${state === 'disabled' ? ' disabled' : ''}>${selectable('star')}</button>${state ? '' : `<button type="button" class="simt-icon-action" aria-label="Share route">${icon('share', 'simt-glyph', { size: 20 })}</button><button type="button" class="simt-icon-action" aria-label="Locate me">${icon('compass', 'simt-glyph', { size: 20 })}</button>`}</div>`,
  chipSelection: chips,
  segmentedControl: segmented,
  singleSelect,
  multiSelect,
  switchControl: (state, uid) =>
    state ? toggle(state, uid) : `<div class="gallery-column">${toggle(null, uid)}${toggle(null, uid, 'Share my location')}</div>`,
  clearableField: field,
  recordRow: (state, uid) => rows(state, uid, state ? 2 : 3),
  reorderableRow: reorder,
  tabStrip: tabs,
  disclosure: (state, uid) => `<div class="gallery-column">${disclosure(state, uid, !state)}</div>`,
  commandPalette: palette,
  sheet,
  dialog,
  toast: (state) =>
    state ? note('toast', state) : `<div class="gallery-column" data-toast-demo>${action(null, { variant: 'secondary', label: 'Save route', glyph: 'arrow' })}<div class="gallery-toast-slot">${note('toast', 'default')}</div></div>`,
  banner: (state) => note('banner', state ?? 'default'),
  emptyState: () =>
    `<div class="simt-empty"><span class="simt-empty-orbit" aria-hidden="true"></span><h4>No saved routes yet</h4><p>Save a route and it waits here, ready offline.</p>${action(null, { ...SEND, label: 'Plan a route' })}</div>`,
  readingStat: (state) =>
    `<div class="simt-reading"${at(state)}><b>2 418<small>m</small></b><span>${{ stale: 'Elevation · 2 h ago', offline: 'Elevation · offline, last known' }[state] ?? 'Elevation · above sea level'}</span></div>`,
  glassPanel: (state) =>
    `<div class="simt-scene gallery-scene"><div class="simt-glass simt-material--glass"${at(state)}>${lantern}${sheen}<p class="simt-eyebrow">Next waypoint</p><p class="simt-glass-reading">1.8<small>km</small></p><p class="simt-card-body">Ridge hut · 24 min at this pace</p></div></div>`,
  liveCapsule: (state) =>
    `<div class="simt-scene gallery-scene"><button type="button" class="simt-capsule simt-material--glass" aria-expanded="${state === 'selected'}"${at(state, state !== 'selected' && state !== 'stale')}><span class="simt-live-dot" aria-hidden="true"></span><span><strong>Navigating to Ridge hut</strong>${state === 'stale' ? 'Last fix 2 min ago' : '1.8 km · 24 min'}</span><span class="simt-capsule-progress" style="--progress:.62" aria-hidden="true"></span></button></div>`,
  commandDock: (state) => {
    const items = [
      ['home', 'Home'],
      ['map', 'Map'],
      ['compass', 'Nearby'],
      ['user', 'You'],
    ];
    const current = state === 'selected' ? 1 : 0;
    return `<div class="simt-scene gallery-scene"><nav class="simt-dock simt-material--glass" aria-label="Sections"${at(state, state !== 'selected')}><span class="simt-thumb" aria-hidden="true"></span>${items
      .map(
        ([glyph, name], index) =>
          `<button type="button"${index === current ? ' aria-current="page"' : ''}${state === 'disabled' && index === items.length - 1 ? ' disabled' : ''}>${selectable(glyph)}${name}</button>`,
      )
      .join('')}</nav></div>`;
  },
  featureCard: (state) => {
    const cards = [
      ['Craft', 'Light that follows you', 'A lantern of the brand’s own light tracks a fine pointer and the rim catches it.', 'C44'],
      ['Motion', 'Depth on touch', 'A control rises 2px as its glow resolves, and sinks the frame you press it.', 'C43'],
      ['Material', 'Glass over the field', 'Four materials, each with a floor that keeps text at 4.5:1 over any scene.', 'C37'],
    ];
    return `<div class="gallery-cards">${(state ? cards.slice(0, 1) : cards)
      .map(
        ([eyebrow, title, body, rule], index) =>
          `<article class="simt-card"${index === 0 ? at(state) : ''}>${lantern}<p class="simt-eyebrow">${eyebrow}</p><h4 class="simt-card-title"><a class="simt-card-link" href="#featureCard">${title}</a></h4><p class="simt-card-body">${body}</p><span class="simt-card-more">Read ${rule}${icon('arrow')}</span></article>`,
      )
      .join('')}</div>`;
  },
  signalMarquee: () => {
    const track = (hidden) =>
      `<ul class="simt-marquee-track"${hidden ? ' aria-hidden="true"' : ''}>${SIGNALS.map((name) => `<li>${name}</li>`).join('')}</ul>`;
    return `<div class="simt-marquee" role="region" aria-label="What 2.5.0 adds" data-marquee><div class="simt-marquee-rail">${track(false)}${track(true)}</div></div>`;
  },
  completionMark: (state) =>
    `<div class="gallery-row"><p class="simt-complete"${at(state)}><span class="simt-complete-mark" aria-hidden="true">${icon('check', '', { size: 22 })}</span><span class="simt-complete-text">${state === 'confirmed' ? 'Route downloaded' : 'Ridge trail · 48 tiles'}</span></p>${state ? '' : action(null, { variant: 'secondary', label: 'Download', glyph: 'arrow' }).replace('<button', '<button data-bloom')}</div>`,
  liveBadge: (state) =>
    `<span class="simt-badge"${at(state)}${state ? '' : ' data-live-badge'}><span class="simt-live-dot" aria-hidden="true"></span>${{ stale: 'Stale', offline: 'Offline' }[state] ?? 'Live'}<time>${{ stale: '2 min ago', offline: 'since 09:12' }[state] ?? 'updated now'}</time></span>`,
  readoutTicker: (state) =>
    `<div class="gallery-row">${renderTicker({ value: 2418, unit: `m${{ stale: ' · 2 h ago', offline: ' · offline' }[state] ?? ''}`, text: '2418 metres', state: state === 'default' ? undefined : (state ?? undefined) })}${state ? '' : action(null, { variant: 'secondary', label: 'New reading' }).replace('<button', '<button data-ticker-next')}</div>`,
  contextSpine: spine,
  horizonRibbon: ribbon,
  bearingScrubber: bearing,
};
