// Results and readings: what an action, a mark, a badge or a ribbon shows when
// something real has happened. Each says it in text; the motion only repeats it.

import { iconSvg } from "../icons/svg.mjs";
import { check } from "../icons/data/check.mjs";
import { close } from "../icons/data/close.mjs";
import { warning } from "../icons/data/warning.mjs";

const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => escapes[character]);

const statusDrawings = { check, alert: warning, close };
/** The mark of a result, or the close button's cross, as markup at `size` px. */
export const statusIcon = (name, className = "simt-status", size = 18) => {
  if (!Object.hasOwn(statusDrawings, name)) throw new TypeError(`Unknown status icon "${name}"`);
  return iconSvg(statusDrawings[name], { size, className });
};

/** Runs a one-shot class animation again, from its start. */
export function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

const running = new WeakSet();

/**
 * Runs `work` from a `.simt-action`: pending while it runs, then confirmed or
 * failed in the button's own words, then the button as it was. A second press
 * while it runs is ignored. Resolves to whether the work succeeded.
 */
export async function runAction(button, work, { confirmed, failed, rest = 2400 } = {}) {
  if (running.has(button)) return false;
  running.add(button);
  const label = button.querySelector(".simt-label") ?? button;
  const original = [...label.childNodes].map((node) => node.cloneNode(true));
  const settle = (state, words) => {
    button.dataset.state = state;
    label.replaceChildren(words);
    label.insertAdjacentHTML("beforebegin", statusIcon(state === "error" ? "alert" : "check"));
  };
  button.setAttribute("aria-busy", "true");
  let ok = true;
  try {
    await work();
    if (confirmed) settle("confirmed", confirmed);
  } catch (error) {
    ok = false;
    if (failed) settle("error", typeof failed === "function" ? failed(error) : failed);
  }
  button.removeAttribute("aria-busy");
  const restore = () => {
    if (button.dataset.state) button.querySelector(".simt-status")?.remove();
    delete button.dataset.state;
    label.replaceChildren(...original);
    running.delete(button);
  };
  // A failure stays until the person presses again, so it is never missed.
  if (!ok && failed) { running.delete(button); button.addEventListener("click", restore, { capture: true, once: true }); }
  else setTimeout(restore, button.dataset.state ? rest : 0);
  return ok;
}

const digit = (value) => `<span class="simt-digit" data-digit="${value}">${[..."0123456789"].map((n) => `<span>${n}</span>`).join("")}</span>`;
export const digitsHtml = (value) => [...String(value)].map((character) => (/\d/.test(character) ? digit(character) : `<span>${escapeHtml(character)}</span>`)).join("");

/** A readout whose digits roll. `text` is what a screen reader hears. */
export const renderTicker = ({ value, unit = "", text = `${value} ${unit}`.trim(), state }) =>
  `<p class="simt-ticker"${state ? ` data-state="${escapeHtml(state)}"` : ""}><span class="simt-sr" role="status">${escapeHtml(text)}</span><span class="simt-digits" aria-hidden="true">${digitsHtml(value)}</span><small aria-hidden="true">${escapeHtml(unit)}</small></p>`;

/** Shows a new value: only the digits that changed roll. */
export function updateTicker(ticker, value, text) {
  const digits = ticker.querySelector(".simt-digits");
  const next = [...String(value)];
  const shape = (characters) => characters.map((character) => (/\d/.test(character) ? "0" : character)).join("");
  const now = [...digits.children].map((column) => column.dataset.digit ?? column.textContent);
  if (shape(now) !== shape(next)) digits.innerHTML = digitsHtml(value);
  else next.forEach((character, index) => { if (/\d/.test(character)) digits.children[index].dataset.digit = character; });
  ticker.querySelector(".simt-sr").textContent = text ?? `${value} ${ticker.querySelector("small")?.textContent ?? ""}`.trim();
}

/** Lands a `.simt-complete` mark once, or returns it to rest with `done: false`. */
export function completeMark(mark, text, { done = true } = {}) {
  const words = mark.querySelector(".simt-complete-text");
  if (words && text !== undefined) words.textContent = text;
  mark.classList.remove("is-blooming");
  if (!done) { delete mark.dataset.state; return; }
  mark.dataset.state = "confirmed";
  replay(mark, "is-blooming");
}

const pulses = new WeakMap();
/** Marks a reading that has just arrived on a `.simt-badge`: one ring, at most every two seconds. */
export function pulseBadge(badge, time) {
  if (time !== undefined) badge.querySelector("time").textContent = time;
  const now = Date.now();
  if (now - (pulses.get(badge) ?? 0) < 2000) return false;
  pulses.set(badge, now);
  replay(badge, "is-reading");
  return true;
}

/** Moves a `.simt-ribbon` or a capsule's progress line to `value`, 0 to 1, and says so. */
export function setProgress(element, value, text) {
  const progress = Math.min(1, Math.max(0, Number(value) || 0));
  element.style.setProperty("--progress", progress);
  const bar = element.matches('[role="progressbar"]') ? element : element.querySelector('[role="progressbar"]');
  bar?.setAttribute("aria-valuenow", Math.round(progress * 100));
  if (text !== undefined) {
    bar?.setAttribute("aria-valuetext", text);
    const words = element.querySelector(".simt-ribbon-elapsed");
    if (words) words.textContent = text;
  }
}
