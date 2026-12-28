// How an icon's published state becomes markup. The build draws the resting list
// with it and the page redraws with it, so both make the same drawing.

const paths = (list, attributes = '') => list.map((d) => `<path${attributes} d="${d}"/>`).join('');

/**
 * The inside of an <svg> for one state, styled by the page: `t` is the selected
 * tint, `o` a solid dot, and the circle is the status dot, drawn when `status`
 * gives its place.
 */
export function drawing({ paths: lines, fills, dots }, status = null) {
  const dot = status ? `<circle cx="${status.cx}" cy="${status.cy}" r="${status.r}"/>` : '';
  return paths(fills, ' class="t"') + paths(lines) + paths(dots, ' class="o"') + dot;
}

export const isStatus = (state) => state.startsWith('status');

/**
 * One state as a standalone SVG in `currentColor`, the same document the package
 * writes (`iconSvg`). `set` is the parsed icons.json.
 */
export function svgFile(set, entry, state, size = set.grid) {
  const { paths: lines, fills, dots } = entry[state];
  const solid = ' fill="currentColor" stroke="none"';
  const tint = ` fill="currentColor" fill-opacity="${set.tint}" stroke="none"`;
  const element = (d, attributes) => `<path d="${d}"${attributes}/>`;
  const all = (list, attributes = '') => list.map((d) => element(d, attributes)).join('');
  const { cx, cy, r } = set.status;
  const width = size < set.line.smallBelow ? set.line.small : set.line.regular;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${set.grid} ${set.grid}" fill="none" ` +
    `stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    all(fills, tint) +
    all(lines) +
    all(dots, solid) +
    (isStatus(state) ? `<circle cx="${cx}" cy="${cy}" r="${r}"${solid}/>` : '') +
    '</svg>'
  );
}
