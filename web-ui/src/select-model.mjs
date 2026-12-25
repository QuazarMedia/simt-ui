// What a select decides, with no document in it: which options a query
// finds, what a key does, what a limit allows and where each option's star sits.

/** Case, accents and Arabic vowel marks never keep a person from a match. */
export const fold = (text) => String(text).normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/** Indexes of the options whose label, description or group holds every word. */
export function findOptions(options, query = "") {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return options.flatMap((option, index) => {
    if (option.hidden) return [];
    const text = fold([option.label, option.description, option.group].filter(Boolean).join(" "));
    return words.every((word) => text.includes(word)) ? [index] : [];
  });
}

/** The label cut around the match, or whole when folding moved its letters. */
export function markLabel(label, query = "") {
  const needle = fold(query.trim());
  const folded = fold(label);
  const start = needle && folded.length === label.length ? folded.indexOf(needle) : -1;
  if (start < 0) return [label, "", ""];
  const end = start + needle.length;
  return [label.slice(0, start), label.slice(start, end), label.slice(end)];
}

export const isFull = (chosen, max) => chosen.length >= (max || Infinity);

/** Adds or removes one option; a disabled option or a full selection refuses. */
export function toggleOption(options, chosen, index, max) {
  if (!options[index] || options[index].disabled) return chosen;
  if (chosen.includes(index)) return chosen.filter((entry) => entry !== index);
  return isFull(chosen, max) ? chosen : [...chosen, index];
}

/** Adds every enabled option in `found`, in order, until the limit. */
export const chooseAll = (options, chosen, found, max) =>
  found.reduce((next, index) => (next.includes(index) ? next : toggleOption(options, next, index, max)), chosen);

/** Clearing leaves a chosen option that is disabled: a person cannot undo it. */
export const clearAll = (options, chosen) => chosen.filter((index) => options[index].disabled);

/** The next enabled option in `found`, wrapping at both ends. */
export function stepOption(options, found, active, step) {
  const open = found.filter((index) => !options[index].disabled);
  if (!open.length) return -1;
  const at = open.indexOf(active);
  if (at < 0) return step > 0 ? open[0] : open.at(-1);
  return open[(at + step + open.length) % open.length];
}

/** What a key means to the combobox, or null when the browser keeps it. */
export function keyIntent({ key, altKey, ctrlKey, metaKey, isComposing }, { open, query = "", search, active = -1, chosen = 0, atStart = true, rtl = false }) {
  if (isComposing || ctrlKey || metaKey) return null;
  if (key === "ArrowDown") return open ? { type: "move", step: 1 } : { type: "open" };
  if (key === "ArrowUp") {
    if (!open) return { type: "open" };
    return altKey ? { type: "close" } : { type: "move", step: -1 };
  }
  if (key === "Enter") return open && active >= 0 ? { type: "toggle" } : null;
  if (key === " " && !query) {
    if (!open) return { type: "open" };
    return active >= 0 ? { type: "toggle" } : null;
  }
  if (key === "Escape") return open || query ? { type: "close" } : null;
  if (key === "Backspace") return !query && chosen ? { type: "removeLast" } : null;
  if (key === (rtl ? "ArrowRight" : "ArrowLeft")) return atStart && chosen ? { type: "chips" } : null;
  if (!search && open && (key === "Home" || key === "End")) return { type: "edge", step: key === "Home" ? 1 : -1 };
  if (!search && key.length === 1 && !altKey) return { type: "typeahead", key };
  return null;
}

const SLOTS = 12;

/** Which star of the sigil an option lights. Past twelve, neighbours share one. */
export const slotOf = (index, total) => (total <= SLOTS ? index : Math.floor((index * SLOTS) / total));

/**
 * The sigil: one star per option on a circle, the chosen ones lit and joined, so
 * every selection draws its own constellation.
 */
export function sigil(total, chosen, { size = 32, inset = 4 } = {}) {
  const slots = Math.min(total, SLOTS);
  const centre = size / 2;
  const round = (value) => Math.round(value * 100) / 100;
  const lit = new Set(chosen.map((index) => slotOf(index, total)));
  const stars = Array.from({ length: slots }, (_, slot) => {
    const turn = (slot / slots) * 2 * Math.PI - Math.PI / 2;
    return {
      x: round(centre + Math.cos(turn) * (centre - inset)),
      y: round(centre + Math.sin(turn) * (centre - inset)),
      lit: lit.has(slot),
    };
  });
  return { stars, shape: stars.filter((star) => star.lit).map(({ x, y }) => `${x},${y}`).join(" ") };
}
