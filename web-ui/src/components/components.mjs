import { initSelect } from "../select.mjs";
import { initBearing } from "./bearing.mjs";
import { initCommandPalette, isBackdrop } from "./overlays.mjs";
import { digitsHtml } from "./readings.mjs";

const clamp = (value) => Math.max(-1, Math.min(1, value));

/** Which tab a key moves to, or null when the key is not the tab strip's. */
export function tabTarget(key, index, count, rtl = false) {
  const step = { [rtl ? "ArrowLeft" : "ArrowRight"]: 1, [rtl ? "ArrowRight" : "ArrowLeft"]: -1 }[key];
  if (step) return (index + step + count) % count;
  return { Home: 0, End: count - 1 }[key] ?? null;
}

/** Shows one tab of a `.simt-tablist` and the panel its `aria-controls` names. */
export function selectTab(tab) {
  for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
    const on = other === tab;
    other.setAttribute("aria-selected", String(on));
    other.tabIndex = on ? 0 : -1;
    const panel = tab.ownerDocument.getElementById(other.getAttribute("aria-controls"));
    if (panel) panel.hidden = !on;
  }
}

/**
 * Wires every SIMT component under `root` from its markup, now and for markup
 * added later: chips and icon toggles, clear buttons, tabs, the dock, the live
 * capsule, dialogs and sheets, reordering, and the light that follows a pointer.
 * Selects (`select[data-simt-select]`), bearing dials (`input[data-simt-bearing]`)
 * and palettes (`dialog.simt-palette`) present now are drawn as well.
 *
 * A toggle dispatches `simt:change` with `{ pressed }`, a dock item and a tab
 * `simt:change`, and a list `simt:reorder` with `{ item, from, to }`. All bubble.
 * Returns a cleanup.
 */
export function initComponents(root = globalThis.document, { announce, messages = {}, view = globalThis.window } = {}) {
  if (!root || !view) return () => {};
  const document = root.ownerDocument ?? root;
  const text = { moved: (name, place, count) => `${name} moved to ${place} of ${count}`, ...messages };
  const bindings = new view.AbortController();
  const listen = (type, listener, options) => root.addEventListener(type, listener, { signal: bindings.signal, ...options });
  const tell = (target, type, detail) => target.dispatchEvent(new view.CustomEvent(type, { bubbles: true, detail }));
  const fine = view.matchMedia("(hover: hover) and (pointer: fine)");
  const still = view.matchMedia("(prefers-reduced-motion: reduce)");
  const isFull = () => {
    const { motion, perf } = document.documentElement.dataset;
    return perf !== "lite" && motion !== "reduced" && motion !== "static" && !still.matches;
  };
  const isRtl = (element) => view.getComputedStyle(element).direction === "rtl";
  const limit = (name, fallback) => parseFloat(view.getComputedStyle(document.documentElement).getPropertyValue(name)) || fallback;

  let region;
  const say = announce ?? ((message) => {
    if (!region) {
      region = document.createElement("div");
      region.className = "simt-sr";
      region.setAttribute("role", "status");
      document.body.append(region);
    }
    region.textContent = message;
  });

  listen("click", (event) => {
    if (event.defaultPrevented) return;
    const hit = (selector) => event.target.closest(selector);
    const toggle = hit(".simt-chip[aria-pressed], .simt-icon-action[aria-pressed]");
    if (toggle && !toggle.disabled) {
      const pressed = toggle.getAttribute("aria-pressed") !== "true";
      toggle.setAttribute("aria-pressed", String(pressed));
      tell(toggle, "simt:change", { pressed });
      return;
    }
    const clear = hit(".simt-clear");
    if (clear) {
      const input = clear.parentElement.querySelector(".simt-input");
      input.value = "";
      input.dispatchEvent(new view.Event("input", { bubbles: true }));
      input.focus();
      return;
    }
    const tab = hit('.simt-tablist > [role="tab"]');
    if (tab) { selectTab(tab); tell(tab, "simt:change"); return; }
    const item = hit(".simt-dock > button");
    if (item) {
      for (const other of item.parentElement.children) other.removeAttribute("aria-current");
      item.setAttribute("aria-current", "page");
      tell(item, "simt:change");
      return;
    }
    const capsule = hit(".simt-capsule[aria-expanded]");
    if (capsule) {
      const open = capsule.getAttribute("aria-expanded") !== "true";
      capsule.setAttribute("aria-expanded", String(open));
      const detail = document.getElementById(capsule.getAttribute("aria-controls"));
      if (detail) detail.hidden = !open;
      return;
    }
    const opener = hit("[data-simt-open]");
    if (opener) {
      const dialog = document.getElementById(opener.dataset.simtOpen);
      if (dialog?.matches(".simt-palette") && palettes.has(dialog)) palettes.get(dialog).open();
      else dialog?.showModal();
      return;
    }
    if (hit("[data-simt-close]")) hit("dialog")?.close(hit("[data-simt-close]").value ?? "");
    else if (isBackdrop(event) && event.target.matches(".simt-dialog, .simt-sheet") && !event.target.hasAttribute("data-persistent")) event.target.close("");
  });

  // Reordering: the grip moves its row with a pointer or with the arrow keys.
  const move = (row, to) => {
    const list = row.parentElement;
    const others = [...list.children].filter((child) => child !== row);
    const tops = new Map(others.map((child) => [child, child.getBoundingClientRect().top]));
    list.insertBefore(row, others[to] ?? null);
    if (!isFull()) return;
    for (const [child, top] of tops) {
      const shift = top - child.getBoundingClientRect().top;
      if (shift) child.animate([{ translate: `0 ${shift}px` }, { translate: "0 0" }], { duration: 240, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    }
  };
  const placeOf = (row) => [...row.parentElement.children].indexOf(row);
  const settled = (row, from) => {
    const to = placeOf(row);
    if (to === from) return;
    say(text.moved(row.dataset.name ?? row.querySelector("strong")?.textContent ?? "", to + 1, row.parentElement.children.length));
    tell(row.parentElement, "simt:reorder", { item: row, from, to });
  };

  listen("keydown", (event) => {
    const tab = event.target.closest('.simt-tablist > [role="tab"]');
    if (tab) {
      const all = [...tab.parentElement.querySelectorAll('[role="tab"]')];
      const next = tabTarget(event.key, all.indexOf(tab), all.length, isRtl(tab));
      if (next === null) return;
      event.preventDefault();
      selectTab(all[next]);
      all[next].focus();
      tell(all[next], "simt:change");
      return;
    }
    const grip = event.target.closest(".simt-grip");
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!grip || !step) return;
    event.preventDefault();
    const row = grip.closest(".simt-row--reorder");
    const from = placeOf(row);
    if (from + step < 0 || from + step >= row.parentElement.children.length) return;
    move(row, from + step);
    grip.focus();
    settled(row, from);
  });

  listen("pointerdown", (event) => {
    const grip = event.target.closest(".simt-grip");
    if (!grip || event.button !== 0) return;
    const row = grip.closest(".simt-row--reorder");
    const from = placeOf(row);
    grip.setPointerCapture(event.pointerId);
    row.classList.add("is-held");
    const middle = (element) => { const box = element.getBoundingClientRect(); return box.top + box.height / 2; };
    const follow = ({ clientY }) => {
      const { previousElementSibling: before, nextElementSibling: after } = row;
      if (before && clientY < middle(before)) move(row, placeOf(row) - 1);
      else if (after && clientY > middle(after)) move(row, placeOf(row) + 1);
    };
    grip.addEventListener("pointermove", follow);
    grip.addEventListener("lostpointercapture", () => {
      row.classList.remove("is-held");
      grip.removeEventListener("pointermove", follow);
      settled(row, from);
    }, { once: true });
  });

  // The lantern, a card's tilt and a dock item's lean: one reading a frame, for
  // a pointer that can hover, only where motion is full (C44).
  let lit = null;
  let frame = 0;
  let last = null;
  const FOLLOWED = ["--lantern-dx", "--lantern-dy", "--tilt-x", "--tilt-y", "--lean-x", "--lean-y"];
  const leave = () => {
    view.cancelAnimationFrame(frame);
    frame = 0;
    FOLLOWED.forEach((name) => lit?.style.removeProperty(name));
    lit = null;
  };
  const light = () => {
    frame = 0;
    if (!lit) return;
    const box = lit.getBoundingClientRect();
    const x = clamp((last.clientX - box.left - box.width / 2) / (box.width / 2));
    const y = clamp((last.clientY - box.top - box.height / 2) / (box.height / 2));
    const set = (name, value) => lit.style.setProperty(name, value);
    if (lit.matches(".simt-dock > button")) {
      const lean = limit("--craft-lean", 3);
      set("--lean-x", `${(x * lean).toFixed(1)}px`);
      set("--lean-y", `${(Math.min(0, y) * lean - lean / 2).toFixed(1)}px`);
      return;
    }
    set("--lantern-dx", `${Math.round((x * box.width) / 2)}px`);
    set("--lantern-dy", `${Math.round((y * box.height) / 2)}px`);
    if (lit.matches(".simt-card")) {
      const tilt = limit("--craft-card-tilt", 3);
      set("--tilt-x", `${(-y * tilt).toFixed(2)}deg`);
      set("--tilt-y", `${(x * tilt).toFixed(2)}deg`);
    }
  };
  listen("pointermove", (event) => {
    const surface = event.pointerType !== "touch" && fine.matches && isFull()
      ? event.target.closest?.(".simt-dock > button, .simt-card, .simt-row, .simt-glass")
      : null;
    if (surface !== lit) { leave(); lit = surface; }
    if (!lit) return;
    last = event;
    frame ||= view.requestAnimationFrame(light);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave, { signal: bindings.signal });

  const all = (selector) => [...root.querySelectorAll(selector)].filter((element) => !element.closest("[inert]"));
  for (const digits of all(".simt-digits:empty[data-value]")) digits.innerHTML = digitsHtml(digits.dataset.value);
  const palettes = new Map(all("dialog.simt-palette").map((palette) => [palette, initCommandPalette(palette, { view })]));
  const cleanups = [
    ...all("select[data-simt-select]").map((select) => initSelect(select, { view })),
    ...all("input[data-simt-bearing]").map((input) => initBearing(input, { view })),
    ...palettes.values(),
  ];
  return () => {
    bindings.abort();
    leave();
    cleanups.forEach((cleanup) => cleanup());
    region?.remove();
  };
}
