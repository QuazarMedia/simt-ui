// The React component. No hooks and no directive, so it renders on a server
// and as a React Server Component as well as in a browser.
import { createElement } from "react";
import { drawIcon } from "./icon.mjs";

const PROP_NAMES = {
  class: "className",
  "fill-opacity": "fillOpacity",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-width": "strokeWidth",
};

const props = (attributes) =>
  Object.fromEntries(Object.entries(attributes).map(([name, value]) => [PROP_NAMES[name] ?? name, value]));

export function SimtIcon({ icon, size, selected, title, statusColor, className, ...rest }) {
  const named = Boolean(title || rest["aria-label"] || rest["aria-labelledby"]);
  const drawing = drawIcon(icon, { size, selected, title, named, statusColor, className });
  return createElement(
    "svg",
    { ...props(drawing.attributes), ...rest },
    title ? createElement("title", { key: "title" }, title) : null,
    drawing.shapes.map(([tag, attributes], index) => createElement(tag, { key: index, ...props(attributes) })),
  );
}
