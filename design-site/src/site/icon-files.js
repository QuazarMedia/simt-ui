import { readFileSync } from 'node:fs';
import { GRID, LINE, STATUS, TINT, icons, iconSvg } from '../../../simt-icons/src/index.js';
import manifest from '../../../simt-icons/package.json' with { type: 'json' };
import { canonicalUrl } from './authority.js';
import { ALIAS_CACHE, crossOriginRule } from './font-cdn.js';
import { zipArchive } from './zip.js';

/**
 * The published icon set, read from the simt-icons package:
 *
 *   /icons/icons.json        every icon with every state, readable from any origin
 *   /icons/simt-icons.zip    the SVGs at rest and selected, the JSON and the license
 */

export const ICONS_ROUTE = 'icons';
const ICONS_BASE = `/${ICONS_ROUTE}`;
export const ICONS_JSON = `${ICONS_BASE}/icons.json`;
export const ICONS_ZIP = `${ICONS_BASE}/simt-icons.zip`;

const LICENSE = new URL('../../../LICENSE', import.meta.url);

function publish() {
  const { version } = manifest;
  const data = {
    version,
    grid: GRID,
    line: LINE,
    tint: TINT,
    status: STATUS,
    icons: icons.map(({ name, label, aliases, mirror, rest, selected, status, statusSelected }) => ({
      name,
      label,
      aliases,
      ...(mirror ? { mirror } : {}),
      rest,
      selected,
      status,
      statusSelected,
    })),
  };
  const json = `${JSON.stringify(data)}\n`;
  const folder = `simt-icons-${version}`;
  const svg = (name, suffix, options) => [`${folder}/svg/${name}${suffix}.svg`, Buffer.from(`${iconSvg(name, options)}\n`)];
  const archive = zipArchive([
    ...icons.flatMap(({ name }) => [svg(name, ''), svg(name, '-selected', { selected: true })]),
    [`${folder}/icons.json`, Buffer.from(json)],
    [`${folder}/LICENSE`, readFileSync(LICENSE)],
  ]);
  return {
    version,
    data,
    jsonUrl: canonicalUrl(ICONS_JSON),
    zipUrl: canonicalUrl(ICONS_ZIP),
    archiveBytes: archive.length,
    outputs: new Map([
      [ICONS_JSON.slice(1), json],
      [ICONS_ZIP.slice(1), archive],
    ]),
    headerRules: [crossOriginRule(ICONS_BASE), [ICONS_ZIP, ALIAS_CACHE]],
  };
}

let published = null;
export function iconSet() {
  published ??= publish();
  return published;
}
