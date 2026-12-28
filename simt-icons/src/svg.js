import { draw, toMarkup } from '../../web-ui/src/icons/draw.mjs';
import { icon } from './set.js';
import * as style from './style.js';

/**
 * One icon as a standalone SVG in `currentColor`. `status` is a CSS colour and
 * draws the dot; `title` names the icon for a reader, which is otherwise hidden
 * from assistive technology.
 */
export function iconSvg(name, { size = 24, selected = false, status = null, title = null } = {}) {
  const entry = icon(name);
  const state = status
    ? { ...entry[selected ? 'statusSelected' : 'status'], dot: style.STATUS }
    : entry[selected ? 'selected' : 'rest'];
  return toMarkup(draw(style, state, { size, title, statusColor: status }));
}
