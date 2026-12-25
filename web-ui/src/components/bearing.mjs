import { escapeHtml } from "./readings.mjs";

const DETENT = 10;
export const wrap = (degrees) => ((Math.round(degrees) % 360) + 360) % 360;
/** The short way round from one heading to another: -180 to 180, positive to the right. */
export const turnTo = (from, to) => { const turn = wrap(to - from); return turn > 180 ? turn - 360 : turn; };
/** The heading under a pointer at `x`, `y` from the dial's centre. */
export const headingAt = (x, y) => wrap((Math.atan2(x, -y) * 180) / Math.PI);

/** What a key does to a heading, or null when the browser keeps it. */
export function bearingKey(key, heading) {
  const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: DETENT, PageDown: -DETENT }[key];
  if (step) return wrap(heading + step);
  return key === "Home" ? 0 : null;
}

const defaults = {
  points: ["N", "E", "S", "W"],
  reading: (heading) => `${String(heading).padStart(3, "0")}°`,
  delta: (turn) => (turn === 0 ? "On target" : `${Math.abs(turn)}° ${turn > 0 ? "right" : "left"} to target`),
  none: "Heading",
};

const point = (degrees, radius) => [120 + Math.sin((degrees * Math.PI) / 180) * radius, 120 - Math.cos((degrees * Math.PI) / 180) * radius].map((value) => Math.round(value * 10) / 10);

const words = ({ heading, target }, text) => (target === null ? text.none : text.delta(turnTo(heading, target)));

const arcAt = ({ heading, target }) => {
  const turn = target === null ? 0 : turnTo(heading, target);
  return { dash: `${Math.abs(turn)} 360`, turn: (turn < 0 ? target : heading) - 90 };
};

/** The dial as markup, for a picture of one state. `initBearing` draws it over a range input. */
export const renderBearing = (state = {}) => dialHtml({ heading: 0, target: null, ...state }, ` style="--heading:${Number(state.heading) || 0}"`);

// Drawn by script the arm turns through the style API, so a strict style-src holds.
function dialHtml({ heading, target, state, messages }, turned = "") {
  const text = { ...defaults, ...messages };
  const arc = arcAt({ heading, target });
  const [x, y] = point(target ?? 0, 104);
  return `<div class="simt-bearing"><div class="simt-bearing-dial"${state ? ` data-state="${escapeHtml(state)}"` : ""}><svg class="simt-bearing-face" viewBox="0 0 240 240" aria-hidden="true" focusable="false"><circle class="simt-bearing-ticks" cx="120" cy="120" r="104" pathLength="360" stroke-dasharray="0.8 9.2" stroke-dashoffset="0.4"/><circle class="simt-bearing-ticks simt-bearing-ticks--major" cx="120" cy="120" r="103" pathLength="360" stroke-dasharray="1.2 88.8" stroke-dashoffset="0.6"/><circle class="simt-bearing-arc" cx="120" cy="120" r="116" pathLength="360" stroke-dasharray="${arc.dash}" transform="rotate(${arc.turn} 120 120)"/>${text.points.map((name, index) => { const [px, py] = point(index * 90, 84); return `<text class="simt-bearing-point" x="${px}" y="${py}">${escapeHtml(name)}</text>`; }).join("")}${target === null ? "" : `<circle class="simt-bearing-corona" cx="${x}" cy="${y}" r="5"/>`}</svg><span class="simt-bearing-arm"${turned}><span class="simt-bearing-thumb"></span></span><span class="simt-bearing-reading" aria-hidden="true"><b>${escapeHtml(text.reading(heading))}</b><span>${escapeHtml(words({ heading, target }, text))}</span></span></div></div>`;
}

const bound = new WeakMap();

/**
 * Draws a bearing dial over a native `<input type="range" min="0" max="359">`.
 * The input keeps the value, its label, its keys and its events; `data-target`
 * is the heading to turn to. Dragging settles on a ten-degree detent nearby.
 * Returns a cleanup that gives the input back.
 */
export function initBearing(input, { messages, view = globalThis.window } = {}) {
  if (!input || !view) return () => {};
  if (bound.has(input)) return bound.get(input);
  const text = { ...defaults, ...messages };
  const { document } = view;
  const holder = document.createElement("template");
  const read = () => ({ heading: wrap(Number(input.value)), target: input.dataset.target === undefined || input.dataset.target === "" ? null : wrap(Number(input.dataset.target)) });
  holder.innerHTML = dialHtml({ ...read(), messages });
  const root = holder.content.firstElementChild;
  const dial = root.firstElementChild;
  const [arm, arc, number, delta] = [".simt-bearing-arm", ".simt-bearing-arc", "b", ".simt-bearing-reading > span"].map((name) => root.querySelector(name));
  input.after(root);
  root.prepend(input);
  input.classList.add("simt-bearing-input");
  // The arm keeps turning past north rather than spinning back round.
  let turned = read().heading;
  let told = -1;
  const paint = () => {
    const now = read();
    if (told !== now.heading) {
      turned += turnTo(turned, now.heading);
      told = now.heading;
    }
    arm.style.setProperty("--heading", turned);
    const { dash, turn } = arcAt(now);
    arc.setAttribute("stroke-dasharray", dash);
    arc.setAttribute("transform", `rotate(${turn} 120 120)`);
    number.textContent = text.reading(now.heading);
    delta.textContent = words(now, text);
    input.setAttribute("aria-valuetext", `${text.reading(now.heading)}, ${words(now, text)}`);
    if (input.disabled) dial.dataset.state = "disabled";
    else if (now.target === now.heading) dial.dataset.state = "selected";
    else delete dial.dataset.state;
  };
  const set = (heading, type = "input") => {
    if (heading !== read().heading) {
      input.value = heading;
      input.dispatchEvent(new view.Event("input", { bubbles: true }));
    }
    if (type === "change") input.dispatchEvent(new view.Event("change", { bubbles: true }));
  };
  const bindings = new view.AbortController();
  const { signal } = bindings;
  let from = null;
  const follow = (event) => {
    const box = dial.getBoundingClientRect();
    const heading = headingAt(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2);
    const notch = Math.round(heading / DETENT) * DETENT;
    set(Math.abs(turnTo(heading, notch)) <= 1 ? wrap(notch) : heading);
  };
  dial.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || input.disabled) return;
    event.preventDefault();
    input.focus({ preventScroll: true });
    dial.setPointerCapture(event.pointerId);
    from = read().heading;
    root.classList.add("is-turning");
    follow(event);
  }, { signal });
  dial.addEventListener("pointermove", (event) => { if (from !== null) follow(event); }, { signal });
  dial.addEventListener("lostpointercapture", () => {
    if (from === null) return;
    const moved = from !== read().heading;
    from = null;
    root.classList.remove("is-turning");
    if (moved) set(read().heading, "change");
  }, { signal });
  input.addEventListener("keydown", (event) => {
    const next = event.metaKey || event.ctrlKey || event.altKey ? null : bearingKey(event.key, read().heading);
    if (next === null) return;
    event.preventDefault();
    set(next, "change");
  }, { signal });
  input.addEventListener("input", paint, { signal });
  document.addEventListener("reset", (event) => { if (event.target === input.form) view.setTimeout(paint); }, { signal });
  const observer = new view.MutationObserver(paint);
  observer.observe(input, { attributes: true, attributeFilter: ["data-target", "disabled", "value"] });
  paint();
  const cleanup = () => {
    if (!bound.delete(input)) return;
    bindings.abort();
    observer.disconnect();
    input.classList.remove("simt-bearing-input");
    input.removeAttribute("aria-valuetext");
    root.replaceWith(input);
  };
  bound.set(input, cleanup);
  return cleanup;
}
