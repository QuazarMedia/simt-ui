// The contact sheet: every icon of a letter range in its states and sizes, for a
// person to look at. `--range c` or `--range d-f`; `--out` names the file.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { GRID, iconSvg, icons, undrawn } from '../src/index.js';
import { inRange } from '../src/resolve.js';

const { values } = parseArgs({
  options: {
    range: { type: 'string', default: 'a-z' },
    out: { type: 'string', default: fileURLToPath(new URL('../build/sheet.html', import.meta.url)) },
  },
});

const DARK = { ground: '#120D16', ink: '#F7F1FA' };
const LIGHT = { ground: '#FAF6F0', ink: '#1B1420' };
const SELECTED = '#FF8C42';
const STATUS_DOT = '#FF7E8A';

// Fixed sizes, so the page height is known without a browser.
const PAGE = { width: 1200, padding: 16, header: 40, gap: 8 };
const CARD = { columns: 5, height: 200 };
const SMALL = { cell: 40 };
const GUIDE = { size: 96, safeFrom: 1.5 };

const drawn = icons.filter((entry) => inRange(entry.name, values.range));
const missing = undrawn.filter((name) => inRange(name, values.range));

const units = Array.from({ length: GRID + 1 }, (_, i) => i);
const safe = GRID - 2 * GUIDE.safeFrom;
const guide =
  `<svg class="guide" viewBox="0 0 ${GRID} ${GRID}" width="${GUIDE.size}" height="${GUIDE.size}" aria-hidden="true">` +
  `<path d="${units.map((i) => `M${i} 0V${GRID}M0 ${i}H${GRID}`).join('')}"/>` +
  `<rect x="${GUIDE.safeFrom}" y="${GUIDE.safeFrom}" width="${safe}" height="${safe}"/></svg>`;

const card = ({ name }) =>
  `<figure><figcaption>${name}</figcaption><div class="large">${guide}${iconSvg(name, { size: GUIDE.size })}</div><div class="row">` +
  iconSvg(name, { size: 16 }) +
  iconSvg(name, { size: 24 }) +
  `<span style="color:${SELECTED}">${iconSvg(name, { size: 48, selected: true })}</span>` +
  iconSvg(name, { size: 48, status: STATUS_DOT }) +
  '</div></figure>';

const inner = PAGE.width - 2 * PAGE.padding;
const perRow = Math.floor(inner / SMALL.cell);
const cardRows = Math.ceil(drawn.length / CARD.columns);
const height =
  PAGE.padding * 2 +
  PAGE.header +
  cardRows * (CARD.height + PAGE.gap) +
  Math.ceil(drawn.length / perRow) * SMALL.cell +
  2 * PAGE.padding;

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>SIMT Icons ${values.range}</title>
<style>
body { width: ${PAGE.width}px; box-sizing: border-box; margin: 0; padding: ${PAGE.padding}px; background: ${DARK.ground}; color: ${DARK.ink}; font: 13px/16px system-ui, sans-serif; }
h1 { height: ${PAGE.header}px; margin: 0; font-size: 16px; }
.cards { display: grid; grid-template-columns: repeat(${CARD.columns}, 1fr); grid-auto-rows: ${CARD.height}px; gap: ${PAGE.gap}px; margin-bottom: ${PAGE.gap}px; }
figure { display: flex; flex-direction: column; align-items: center; justify-content: space-between; box-sizing: border-box; margin: 0; padding: 8px; border: 1px solid #ffffff24; border-radius: 12px; }
.large { position: relative; width: ${GUIDE.size}px; height: ${GUIDE.size}px; }
.large > svg { position: absolute; inset: 0; }
.guide { fill: none; stroke: #ffffff33; stroke-width: .08; }
.guide rect { stroke: #00e5ff80; }
.row { display: flex; align-items: center; gap: 14px; }
.row span, .row svg, .strip svg { display: block; }
.strip { display: grid; grid-template-columns: repeat(${perRow}, ${SMALL.cell}px); grid-auto-rows: ${SMALL.cell}px; place-items: center; padding: ${PAGE.padding}px 0; background: ${LIGHT.ground}; color: ${LIGHT.ink}; }
</style>
<h1>SIMT Icons ${values.range}: ${drawn.length} drawn, ${missing.length} to draw</h1>
<div class="cards">${drawn.map(card).join('')}</div>
<div class="strip">${drawn.map(({ name }) => iconSvg(name)).join('')}</div>
</html>
`;

const out = resolve(values.out);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
process.stdout.write(
  `${out}\nundrawn (${missing.length}): ${missing.join(', ') || 'none'}\npage height: ${height}\n`,
);
