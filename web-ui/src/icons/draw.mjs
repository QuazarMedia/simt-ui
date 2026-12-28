// The one place an icon's data becomes shapes. It is shared by the SIMT Icons
// package and every web entry, so it imports nothing and is handed the numbers
// of the family as `style`: { GRID, LINE, TINT }.

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ENTITIES[character]);

/**
 * One state of an icon (`paths`, `fills`, `dots` and the status `dot`, a circle)
 * as `{ attributes, title, shapes }`, each shape a tag and its attributes. The
 * drawing is hidden from assistive technology unless it is `named`.
 */
export function draw(
  { GRID, LINE, TINT },
  { paths = [], fills = [], dots = [], dot },
  { size = 24, title = null, named = Boolean(title), statusColor = null } = {},
) {
  const path = (d, painted) => ["path", { d, ...painted }];
  const shapes = [
    ...fills.map((d) => path(d, { fill: "currentColor", "fill-opacity": TINT, stroke: "none" })),
    ...paths.map((d) => path(d)),
    ...dots.map((d) => path(d, { fill: "currentColor", stroke: "none" })),
  ];
  if (dot) {
    // A dot without a colour of its own is marked, for a stylesheet to colour.
    const unpainted = statusColor ? {} : { "data-simt-dot": "" };
    shapes.push(["circle", { cx: dot.cx, cy: dot.cy, r: dot.r, fill: statusColor || "currentColor", stroke: "none", ...unpainted }]);
  }
  return {
    attributes: {
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      viewBox: `0 0 ${GRID} ${GRID}`,
      fill: "none",
      stroke: "currentColor",
      "stroke-width": size < LINE.smallBelow ? LINE.small : LINE.regular,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      ...(named ? { role: "img" } : { "aria-hidden": "true" }),
    },
    title,
    shapes,
  };
}

const written = (attributes) =>
  Object.entries(attributes)
    .map(([name, value]) => ` ${name}="${escape(value)}"`)
    .join("");

/** What `draw` returns, as SVG markup with every value escaped. */
export function toMarkup({ attributes, title, shapes }) {
  return (
    `<svg${written(attributes)}>` +
    (title ? `<title>${escape(title)}</title>` : "") +
    shapes.map(([tag, own]) => `<${tag}${written(own)}/>`).join("") +
    "</svg>"
  );
}
