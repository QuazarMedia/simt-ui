import { icon } from './set.js';
import { GRID, LINE, STATUS, TINT } from './style.js';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ENTITIES[character]);

/**
 * One icon as a standalone SVG in `currentColor`. `status` is a CSS colour and
 * draws the dot; `title` names the icon for a reader, which is otherwise hidden
 * from assistive technology.
 */
export function iconSvg(name, { size = 24, selected = false, status = null, title = null } = {}) {
  const entry = icon(name);
  const state = status
    ? entry[selected ? 'statusSelected' : 'status']
    : entry[selected ? 'selected' : 'rest'];
  const paths = (list, attributes = '') => list.map((d) => `<path d="${escape(d)}"${attributes}/>`).join('');
  const dot = status
    ? `<circle cx="${STATUS.cx}" cy="${STATUS.cy}" r="${STATUS.r}" fill="${escape(status)}" stroke="none"/>`
    : '';
  const naming = title ? 'role="img"' : 'aria-hidden="true"';
  const width = size < LINE.smallBelow ? LINE.small : LINE.regular;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${escape(size)}" height="${escape(size)}" viewBox="0 0 ${GRID} ${GRID}" fill="none" ` +
    `stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${naming}>` +
    (title ? `<title>${escape(title)}</title>` : '') +
    paths(state.fills, ` fill="currentColor" fill-opacity="${TINT}" stroke="none"`) +
    paths(state.paths) +
    paths(state.dots, ' fill="currentColor" stroke="none"') +
    dot +
    '</svg>'
  );
}
