// An icon without a framework: as markup, or as an element.
import { toMarkup } from "./draw.mjs";
import { drawIcon } from "./icon.mjs";

/** An icon as a standalone SVG in `currentColor`. A `title` names it for a reader. */
export const iconSvg = (icon, options) => toMarkup(drawIcon(icon, options));

/** The same drawing as an SVG element of `document`. */
export function iconElement(document, icon, options) {
  const { attributes, title, shapes } = drawIcon(icon, options);
  const { xmlns: namespace, ...own } = attributes;
  const element = (tag, values) => {
    const node = document.createElementNS(namespace, tag);
    for (const [name, value] of Object.entries(values)) node.setAttribute(name, value);
    return node;
  };
  const svg = element("svg", own);
  if (title) {
    const name = element("title", {});
    name.textContent = title;
    svg.append(name);
  }
  svg.append(...shapes.map(([tag, values]) => element(tag, values)));
  return svg;
}
