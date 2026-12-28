// Reads the compact data of the generated modules and draws it for the web.
import { draw } from "./draw.mjs";
import * as style from "./style.mjs";

// A number in a selected list stands for an entry of the list it was taken from.
const picked = (list, from) => list?.map((entry) => (typeof entry === "number" ? from[entry] : entry));

function stateOf({ paths, dots, status: dot, selected: on }, selected) {
  if (!selected || !on) return { paths, dots, dot };
  const own = picked(on.paths, paths) ?? paths;
  return { paths: own, fills: picked(on.fills, own), dots, dot };
}

/** `draw` for a generated icon, with what every web drawing carries. */
export function drawIcon(icon, { selected = false, className, ...options } = {}) {
  if (!icon) throw new TypeError("No icon was given. Names are the exports of @simt-dev/web-ui/icons.");
  const drawing = draw(style, stateOf(icon, selected), options);
  Object.assign(drawing.attributes, {
    focusable: "false",
    // Without a size a stylesheet sizes the icon, so icons.css chooses its line.
    ...(options.size === undefined ? { "data-simt-icon": "" } : {}),
    ...(className ? { class: className } : {}),
    ...(icon.mirror ? { "data-simt-mirror": "" } : {}),
  });
  return drawing;
}
