import { findOptions } from "../select-model.mjs";
import { statusIcon } from "./readings.mjs";

const element = (document, tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (tag === "button") node.type = "button";
  node.append(...children);
  return node;
};
const markup = (node, html) => { node.insertAdjacentHTML("afterbegin", html); return node; };

/** Closes a dialog a person clicked outside of. Its own padding is not outside. */
export function isBackdrop(event) {
  if (event.target.localName !== "dialog") return false;
  const { left, right, top, bottom } = event.target.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

/**
 * Asks before something that cannot be undone. Resolves to true only when the
 * person presses the confirming action; Escape, Close and the backdrop are no.
 */
export function confirmAction({ title, body, confirm, cancel = "Cancel", close = "Close", danger = true, document = globalThis.document }) {
  const make = (...args) => element(document, ...args);
  const id = `simt-confirm-${Date.now().toString(36)}`;
  const dialog = make("dialog", "simt-dialog");
  const heading = make("h2", "", title);
  heading.id = id;
  dialog.setAttribute("aria-labelledby", id);
  const button = (words, look, value) => {
    const node = make("button", look, words);
    node.addEventListener("click", () => dialog.close(value));
    return node;
  };
  const dismiss = markup(button("", "simt-icon-action", ""), statusIcon("close", "simt-glyph", 20));
  dismiss.setAttribute("aria-label", close);
  // The safe answer comes first, so it takes focus when the dialog opens.
  const keep = button(cancel, "simt-action simt-action--secondary", "");
  keep.autofocus = true;
  dialog.append(
    make("div", "simt-dialog-head", heading, dismiss),
    ...(body ? [make("p", "", body)] : []),
    make("div", "simt-dialog-actions", keep, button(confirm, `simt-action simt-action--${danger ? "danger" : "primary"}`, "yes")),
  );
  if (body) { dialog.children[1].id = `${id}-body`; dialog.setAttribute("aria-describedby", `${id}-body`); }
  dialog.addEventListener("click", (event) => { if (isBackdrop(event)) dialog.close(""); });
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => { resolve(dialog.returnValue === "yes"); dialog.remove(); }, { once: true });
  });
}

const regions = new WeakMap();
const regionFor = (document) => {
  let region = regions.get(document);
  if (!region?.isConnected) {
    region = element(document, "div", "simt-toasts");
    region.setAttribute("role", "status");
    region.popover = "manual";
    document.body.append(region);
    regions.set(document, region);
  }
  return region;
};

/** How long a toast stays, in ms: a failure or unfinished work stays until it is dealt with. */
export const toastTime = ({ tone, action, duration }) => duration ?? (tone === "error" || tone === "pending" ? 0 : action ? 10000 : 6000);

/**
 * Reports a result. `tone` is `confirmed`, `error`, `pending` or none; `action`
 * is `{ label, run }`, such as Undo. The timer waits while a person points at or
 * focuses the toast. Returns `{ update, close }`.
 */
export function showToast(options, { document = globalThis.document } = {}) {
  const region = regionFor(document);
  const toast = element(document, "div", "simt-toast simt-material--glass is-arriving");
  let timer = 0;
  let current = {};
  const close = () => {
    clearTimeout(timer);
    toast.remove();
    if (!region.childElementCount) region.hidePopover?.();
  };
  const start = () => {
    clearTimeout(timer);
    const time = toastTime(current);
    if (time) timer = setTimeout(close, time);
  };
  const update = (next) => {
    current = { ...current, ...next };
    const { message, tone, action, dismiss = "Dismiss" } = current;
    if (tone) toast.dataset.state = tone;
    else delete toast.dataset.state;
    const mark = element(document, "span", "simt-note-icon");
    mark.setAttribute("aria-hidden", "true");
    mark.innerHTML = tone === "pending" ? '<span class="simt-orbit"></span>' : statusIcon(tone === "error" ? "alert" : "check", "");
    const parts = [mark, element(document, "span", "simt-note-text", element(document, "strong", "", message))];
    if (action) {
      const act = element(document, "button", "simt-action simt-action--secondary", action.label);
      act.addEventListener("click", () => { close(); action.run?.(); });
      parts.push(act);
    }
    const shut = markup(element(document, "button", "simt-icon-action"), statusIcon("close", "simt-glyph", 20));
    shut.setAttribute("aria-label", dismiss);
    shut.addEventListener("click", close);
    toast.replaceChildren(...parts, shut);
    start();
  };
  for (const type of ["pointerenter", "focusin"]) toast.addEventListener(type, () => clearTimeout(timer));
  for (const type of ["pointerleave", "focusout"]) toast.addEventListener(type, start);
  // Raised again on every toast, so it stands above a dialog opened since the last.
  region.hidePopover?.();
  region.showPopover?.();
  region.append(toast);
  update(options);
  return { update, close };
}

/**
 * The command palette: a search field over a listbox of `[role="option"]` links
 * or items. Filters by text, moves with the arrows and runs an option on Enter
 * or click by calling `onRun(option)`, or by clicking the link it holds. `hotkey`
 * opens it with Cmd or Ctrl. Returns a cleanup.
 */
export function initCommandPalette(palette, { hotkey = "k", onRun, view = globalThis.window } = {}) {
  if (!palette || !view) return () => {};
  const { document } = view;
  const input = palette.querySelector('[role="combobox"]');
  const list = palette.querySelector('[role="listbox"]');
  const empty = palette.querySelector("[data-empty]");
  const bindings = new view.AbortController();
  const { signal } = bindings;
  const options = () => [...list.querySelectorAll('[role="option"]')];
  const shown = () => options().filter((option) => !option.hidden);
  const activate = (option) => {
    for (const other of options()) other.setAttribute("aria-selected", String(other === option));
    if (!option) { input.removeAttribute("aria-activedescendant"); return; }
    option.id ||= `${list.id || "simt-palette"}-${options().indexOf(option)}`;
    input.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  };
  const filter = () => {
    const all = options();
    const found = new Set(findOptions(all.map((option) => ({ label: option.dataset.search ?? option.textContent })), input.value));
    all.forEach((option, index) => { option.hidden = !found.has(index); });
    if (empty) empty.hidden = found.size > 0;
    activate(shown()[0]);
  };
  const run = (option) => {
    if (!option) return;
    if (palette.localName === "dialog") palette.close();
    if (onRun) onRun(option);
    else option.querySelector("a, button")?.click();
  };
  const open = () => {
    input.value = "";
    filter();
    if (!palette.open) palette.showModal?.();
    input.focus();
  };
  input.addEventListener("input", filter, { signal });
  palette.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    const all = shown();
    const at = all.findIndex((option) => option.getAttribute("aria-selected") === "true");
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && all.length) activate(all[(at + step + all.length) % all.length]);
    else if (event.key === "Enter" && event.target === input) run(all[at]);
    else return;
    event.preventDefault();
  }, { signal });
  list.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]');
    // A link in an option navigates by itself, with every modifier it knows.
    if (option && !(event.target.closest("a") && !onRun)) run(option);
  }, { signal });
  if (palette.localName === "dialog") {
    palette.addEventListener("click", (event) => { if (isBackdrop(event)) palette.close(); }, { signal });
    if (hotkey) document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.altKey || event.shiftKey || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== hotkey) return;
      event.preventDefault();
      if (palette.open) palette.close();
      else open();
    }, { signal });
  }
  const cleanup = () => bindings.abort();
  return Object.assign(cleanup, { open });
}
