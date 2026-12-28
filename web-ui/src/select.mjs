import { iconSvg } from "./icons/svg.mjs";
import { check } from "./icons/data/check.mjs";
import { chevronDown } from "./icons/data/chevron-down.mjs";
import { close } from "./icons/data/close.mjs";
import { chooseAll, clearAll, findOptions, isFull, keyIntent, markLabel, sigil, slotOf, stepOption, toggleOption } from "./select-model.mjs";

const HUES = 6;
const SEARCH_FROM = 8;
const noop = () => {};
const bound = new WeakMap();
let sequence = 0;

const defaults = {
  placeholder: "",
  open: "Show options",
  remove: (label) => `Remove ${label}`,
  more: (labels) => `Show ${labels.length} more chosen: ${labels.join(", ")}`,
  count: (chosen, total) => `${chosen} of ${total} chosen`,
  limit: (max) => `Up to ${max}. Remove one to choose another.`,
  added: (label, count) => `${label} added. ${count} chosen.`,
  removed: (label, count) => `${label} removed. ${count} chosen.`,
  selected: (label) => `${label} chosen.`,
  chosen: "Chosen",
  all: "Choose all",
  clear: "Clear",
  empty: (query) => `Nothing matches “${query}”`,
  pending: "Loading options",
};

const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (value) => String(value).replace(/[&<>"']/g, (character) => escapes[character]);
const glyph = (name, icon, size) => iconSvg(icon, { size, className: `simt-select__${name}` });
const star = '<span class="simt-select__star" aria-hidden="true"></span>';
const describe = (...ids) => { const all = ids.filter(Boolean).join(" "); return all ? ` aria-describedby="${esc(all)}"` : ""; };
const flag = (name, on) => (on ? ` ${name}="true"` : "");

// The words the field rests on: the one choice, or what to do while there is none.
const restText = ({ multiple, options, chosen }) => (multiple || !chosen.length ? "" : options[chosen[0]].label);
const hintText = ({ multiple, chosen, open, search, options }, text) => {
  if (!chosen.length) return text.placeholder || (multiple ? "Choose any" : "Choose one");
  return !multiple && open && search ? options[chosen[0]].label : "";
};

const sigilHtml = ({ options, chosen }) => {
  const { stars, shape } = sigil(options.length, chosen);
  const hues = new Map([...chosen].reverse().map((index) => [slotOf(index, options.length), index % HUES]));
  return `<polygon points="${shape}"/>${stars.map(({ x, y, lit }, slot) => `<circle cx="${x}" cy="${y}" r="1.9" data-hue="${hues.get(slot) ?? 0}"${flag("data-lit", lit)}/>`).join("")}`;
};

const chipsHtml = ({ options, chosen, visible = 4, expanded, fresh, disabled }, text) => {
  const hidden = expanded ? 0 : Math.max(0, chosen.length - visible);
  const more = hidden
    ? `<li><button type="button" class="simt-select__more" tabindex="-1" data-more aria-label="${esc(text.more(chosen.slice(0, hidden).map((index) => options[index].label)))}">+${hidden}</button></li>`
    : "";
  return more + chosen
    .slice(hidden)
    .map((index) => {
      const { label, disabled: locked } = options[index];
      return `<li><button type="button" class="simt-select__chip" tabindex="-1" data-chip="${index}" data-hue="${index % HUES}"${flag("data-fresh", index === fresh)}${disabled || locked ? " disabled" : ""} aria-label="${esc(text.remove(label))}">${star}<span class="simt-select__chip-label">${esc(label)}</span>${glyph("remove", close, 18)}</button></li>`;
    })
    .join("");
};

const optionHtml = ({ options, chosen, id, query, max }, index) => {
  const { label, description, disabled } = options[index];
  const [before, match, after] = markLabel(label, query);
  const on = chosen.includes(index);
  return `<div class="simt-select__option" role="option" id="${id}-option-${index}" data-option="${index}" data-hue="${index % HUES}" aria-selected="${on}"${flag("aria-disabled", disabled || (!on && isFull(chosen, max)))}>${star}<span class="simt-select__text"><span>${esc(before)}${match ? `<mark>${esc(match)}</mark>` : ""}${esc(after)}</span>${description ? `<small>${esc(description)}</small>` : ""}</span>${glyph("check", check, 22)}</div>`;
};

const listHtml = (state) => {
  const found = findOptions(state.options, state.query);
  const groups = [];
  for (const index of found) {
    const { group = "" } = state.options[index];
    if (groups.at(-1)?.group !== group) groups.push({ group, items: [] });
    groups.at(-1).items.push(optionHtml(state, index));
  }
  return groups
    .map(({ group, items }, at) =>
      group
        ? `<div role="group" aria-labelledby="${state.id}-group-${at}"><div class="simt-select__group" id="${state.id}-group-${at}">${esc(group)}</div>${items.join("")}</div>`
        : items.join(""),
    )
    .join("");
};

/**
 * The control as markup, for the first paint of a server-rendered page or a
 * picture of one state. `initSelect` draws the same markup over a select.
 */
export function renderSelect(input) {
  const text = { ...defaults, ...input.messages };
  const state = { chosen: [], query: "", max: 0, multiple: true, ...input };
  const { id, options, chosen, multiple, compact, inline, search, disabled, invalid, pending, labelledby, describedby, max } = state;
  return `<div class="simt-select${multiple ? "" : " simt-select--single"}${compact ? " simt-select--compact" : ""}${inline ? " simt-select--inline" : ""}"${flag("data-disabled", disabled)}${flag("data-invalid", invalid)}${flag("aria-busy", pending)}>
  <div class="simt-select__field"${state.state ? ` data-state="${esc(state.state)}"` : ""}>
    ${multiple ? `<ul class="simt-select__chips" role="list" aria-label="${esc(text.chosen)}">${chipsHtml(state, text)}</ul>` : `<span class="simt-select__lead" data-hue="${(chosen[0] ?? 0) % HUES}"${chosen.length ? "" : " hidden"}>${star}</span>`}
    <input class="simt-select__input" id="${id}-input" type="text" role="combobox" autocomplete="off" autocapitalize="none" spellcheck="false" aria-autocomplete="${search ? "list" : "none"}" aria-haspopup="listbox" aria-expanded="${Boolean(inline)}" aria-controls="${id}-list"${labelledby ? ` aria-labelledby="${esc(labelledby)}"` : ""}${describe(describedby, multiple && `${id}-count`)}${flag("aria-invalid", invalid)} value="${esc(restText(state))}" placeholder="${esc(hintText(state, text))}"${search ? "" : ' readonly inputmode="none"'}${disabled ? " disabled" : ""}>
    <button type="button" class="simt-select__toggle" tabindex="-1" aria-label="${esc(text.open)}"${disabled ? " disabled" : ""}>${multiple ? `<span class="simt-select__number" aria-hidden="true">${chosen.length || ""}</span><svg class="simt-select__sigil" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${sigilHtml(state)}</svg>` : glyph("chevron", chevronDown, compact ? 18 : 20)}</button>
  </div>
  <div class="simt-select__panel"${inline ? "" : ' popover="manual" hidden'}>
    <div class="simt-select__list" role="listbox" id="${id}-list"${flag("aria-multiselectable", multiple)}${labelledby ? ` aria-labelledby="${esc(labelledby)}"` : ""}>${listHtml(state)}</div>
    <p class="simt-select__empty" hidden></p>
    ${multiple ? `<div class="simt-select__foot"><span class="simt-select__count" id="${id}-count">${esc(text.count(chosen.length, max || options.length))}</span><button type="button" data-all${max ? " hidden" : ""}>${esc(text.all)}</button><button type="button" data-clear>${esc(text.clear)}</button></div>` : ""}
  </div>
  <span class="simt-select__status" role="status"></span>
</div>`;
}

function readOptions(select) {
  return [...select.options].map((option) => {
    const group = option.parentElement?.localName === "optgroup" ? option.parentElement : null;
    return {
      value: option.value,
      label: option.label || option.textContent.trim(),
      description: option.dataset.description ?? "",
      group: group?.label ?? "",
      disabled: option.disabled || Boolean(group?.disabled),
      hidden: option.hidden,
    };
  });
}

/** Repaints a select whose value or selected options a script has just set. */
export const syncSelect = (select) => bound.get(select)?.sync();

/**
 * Draws a SIMT select over a native `<select>`, or a multi-select over a native
 * `<select multiple>`. The select keeps the value, so the form, its reset and
 * every `change` listener work as before, and without this script the page still
 * has the native control. Returns a cleanup that gives the select back.
 */
export function initSelect(select, { messages = {}, max, search, inline, compact, visible, view = globalThis.window } = {}) {
  if (!select || !view) return noop;
  if (bound.has(select)) return bound.get(select).cleanup;
  if (select.localName !== "select") throw new TypeError("initSelect needs a <select>");

  const { document } = view;
  const { dataset } = select;
  const { multiple } = select;
  // A single select's own prompt, `<option value="" disabled hidden>`, is its placeholder.
  const prompt = dataset.placeholder ?? [...select.options].find((option) => option.hidden && !option.value)?.label;
  const text = { ...defaults, ...(prompt ? { placeholder: prompt } : {}), ...messages };
  const id = select.id || `simt-select-${++sequence}`;
  const labels = [...select.labels];
  labels.forEach((label, index) => { label.id ||= `${id}-label-${index}`; });
  const spoken = select.getAttribute("aria-label");
  const named = select.getAttribute("aria-labelledby") || (spoken ? "" : labels.map((label) => label.id).join(" "));

  const state = {
    id,
    multiple,
    compact: compact ?? dataset.size === "compact",
    options: readOptions(select),
    chosen: [],
    query: "",
    max: Number(max ?? dataset.max) || 0,
    inline: inline ?? dataset.display === "inline",
    visible: Number(visible ?? dataset.visible) || 4,
    labelledby: named,
    describedby: select.getAttribute("aria-describedby"),
    messages: text,
  };
  state.search = search ?? (dataset.search ? dataset.search === "true" : state.options.length >= SEARCH_FROM);
  const readChosen = () => {
    const now = [...select.options].flatMap((option, index) => (option.selected && !option.hidden ? [index] : []));
    state.chosen = [...state.chosen.filter((index) => now.includes(index)), ...now.filter((index) => !state.chosen.includes(index))];
  };
  readChosen();

  const holder = document.createElement("template");
  holder.innerHTML = renderSelect(state);
  const root = holder.content.firstElementChild;
  select.after(root);
  const $ = (name) => root.querySelector(`.simt-select__${name}`);
  const [field, chips, input, toggle, panel, list, empty, count, status] = ["field", "chips", "input", "toggle", "panel", "list", "empty", "count", "status"].map($);
  if (spoken && !named) [input, list].forEach((element) => element.setAttribute("aria-label", spoken));
  const kept = { tabIndex: select.tabIndex, hidden: select.getAttribute("aria-hidden") };
  select.classList.add("simt-select__native");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");
  // The select stays inside, under the field, where a required message points.
  root.prepend(select);
  labels.forEach((label) => { if (label.htmlFor) label.htmlFor = input.id; });

  let open = state.inline;
  let active = -1;
  let typed = "";
  let typedAt = 0;
  const found = () => findOptions(state.options, state.query);
  const optionAt = (index) => list.querySelector(`[data-option="${index}"]`);

  const paintActive = (keys) => {
    list.querySelector("[data-active]")?.removeAttribute("data-active");
    const element = active >= 0 ? optionAt(active) : null;
    if (element) {
      element.dataset.active = keys ? "keys" : "pointer";
      input.setAttribute("aria-activedescendant", element.id);
      if (keys) element.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  };
  const paintList = () => {
    list.innerHTML = listHtml(state);
    const none = !found().length;
    empty.hidden = !none;
    empty.textContent = none ? (state.pending ? text.pending : text.empty(state.query)) : "";
    if (!optionAt(active)) active = -1;
    paintActive(true);
  };
  // While a single select's list is open its input filters; otherwise it reads the choice.
  const rest = () => { if (!multiple && !state.query) input.value = open && state.search && !state.inline ? "" : restText(state); };
  const paint = (fresh) => {
    const { chosen, options } = state;
    if (multiple) {
      chips.innerHTML = chipsHtml({ ...state, fresh }, text);
      $("sigil").innerHTML = sigilHtml(state);
      $("number").textContent = chosen.length || "";
      count.textContent = isFull(chosen, state.max) ? text.limit(state.max) : text.count(chosen.length, state.max || options.length);
    } else {
      const lead = $("lead");
      lead.hidden = !chosen.length;
      lead.dataset.hue = (chosen[0] ?? 0) % HUES;
      rest();
    }
    input.placeholder = hintText({ ...state, open }, text);
    for (const element of list.querySelectorAll("[data-option]")) {
      const index = Number(element.dataset.option);
      const on = chosen.includes(index);
      element.setAttribute("aria-selected", String(on));
      if (options[index].disabled || (!on && isFull(chosen, state.max))) element.setAttribute("aria-disabled", "true");
      else element.removeAttribute("aria-disabled");
    }
    if (multiple) {
      root.querySelector("[data-clear]").disabled = clearAll(options, chosen).length === chosen.length;
      root.querySelector("[data-all]").disabled = chooseAll(options, chosen, found(), state.max).length === chosen.length;
    }
    if (open && !state.inline) place();
  };
  const place = () => {
    const box = field.getBoundingClientRect();
    const gap = 8;
    const height = view.visualViewport?.height ?? view.innerHeight;
    const [above, below] = [box.top - 2 * gap, height - box.bottom - 2 * gap];
    const up = below < Math.min(320, panel.scrollHeight) && above > below;
    const width = Math.min(Math.max(box.width, state.compact ? 220 : 280), view.innerWidth - 2 * gap);
    root.dataset.placement = up ? "above" : "below";
    Object.assign(panel.style, {
      width: `${width}px`,
      left: `${Math.min(Math.max(gap, view.getComputedStyle(root).direction === "rtl" ? box.right - width : box.left), view.innerWidth - width - gap)}px`,
      top: up ? "auto" : `${box.bottom + gap}px`,
      bottom: up ? `${view.innerHeight - box.top + gap}px` : "auto",
      maxHeight: `${Math.max(160, Math.min(420, up ? above : below))}px`,
    });
  };
  const setOpen = (next) => {
    if (state.inline || next === open || (next && input.disabled)) return;
    open = next;
    if (next) {
      panel.hidden = false;
      panel.showPopover?.();
      place();
      view.addEventListener("scroll", place, { capture: true, passive: true });
      view.addEventListener("resize", place);
      view.visualViewport?.addEventListener("resize", place);
    } else {
      panel.hidePopover?.();
      panel.hidden = true;
      stopPlacing();
      active = -1;
      state.expanded = false;
      setQuery("");
      paint();
    }
    rest();
    input.placeholder = hintText({ ...state, open }, text);
    input.setAttribute("aria-expanded", String(next));
    root.toggleAttribute("data-open", next);
    paintActive();
  };
  const stopPlacing = () => {
    view.removeEventListener("scroll", place, { capture: true });
    view.removeEventListener("resize", place);
    view.visualViewport?.removeEventListener("resize", place);
  };
  const setQuery = (query) => {
    if (query && input.value !== query) input.value = query;
    if (state.query === query) return;
    state.query = query;
    if (!query) { input.value = ""; rest(); }
    paintList();
  };
  const commit = (next, fresh) => {
    if (next === state.chosen || next.join() === state.chosen.join()) return false;
    state.chosen = next;
    if (multiple) [...select.options].forEach((option, index) => { option.selected = next.includes(index); });
    else select.selectedIndex = next[0] ?? -1;
    paint(fresh);
    select.dispatchEvent(new view.Event("input", { bubbles: true }));
    select.dispatchEvent(new view.Event("change", { bubbles: true }));
    return true;
  };
  const toggleAt = (index) => {
    if (!multiple) {
      if (!state.options[index] || state.options[index].disabled) return;
      if (commit([index])) status.textContent = text.selected(state.options[index].label);
      if (!state.inline) act.close();
      return;
    }
    const next = toggleOption(state.options, state.chosen, index, state.max);
    const added = next.length > state.chosen.length;
    if (commit(next, added ? index : undefined)) status.textContent = text[added ? "added" : "removed"](state.options[index].label, next.length);
    else if (state.options[index] && !state.options[index].disabled) status.textContent = text.limit(state.max);
  };
  const chipButtons = () => [...chips.querySelectorAll("button:not(:disabled)")];

  const act = {
    open: ({ pointer } = {}) => { setOpen(true); active = state.chosen.find((index) => !state.options[index].disabled) ?? stepOption(state.options, found(), -1, 1); paintActive(true); if (pointer) paintActive(); },
    close: () => { setQuery(""); setOpen(false); },
    move: ({ step }) => { active = stepOption(state.options, found(), active, step); paintActive(true); },
    edge: ({ step }) => { active = stepOption(state.options, found(), -1, step); paintActive(true); },
    toggle: () => { const index = active; toggleAt(index); setQuery(""); if (!open) return; active = index; paintActive(true); },
    removeLast: () => { const last = state.chosen.findLast((index) => !state.options[index].disabled); if (last !== undefined) toggleAt(last); },
    chips: () => chipButtons().at(-1)?.focus(),
    typeahead: ({ key }) => {
      const now = Date.now();
      typed = now - typedAt < 700 ? typed + key : key;
      typedAt = now;
      setOpen(true);
      const hit = findOptions(state.options.map(({ label, disabled }) => ({ label: disabled ? "" : label })), typed)
        .find((index) => markLabel(state.options[index].label, typed)[0] === "");
      if (hit !== undefined) { active = hit; paintActive(true); }
    },
  };

  const isRtl = () => view.getComputedStyle(root).direction === "rtl";
  const onKey = (event) => {
    const chip = event.target.closest?.(".simt-select__chips button");
    if (chip) {
      const all = chipButtons();
      const at = all.indexOf(chip);
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key] * (isRtl() ? -1 : 1);
      if (step) (all[at + step] ?? (step > 0 ? input : chip)).focus();
      else if ((event.key === "Delete" || event.key === "Backspace") && chip.dataset.chip) {
        toggleAt(Number(chip.dataset.chip));
        (chipButtons()[at] ?? input).focus();
      } else return;
      event.preventDefault();
      return;
    }
    if (event.target !== input) {
      if (event.key === "Escape" && open && !state.inline) { event.preventDefault(); input.focus(); act.close(); }
      return;
    }
    const intent = keyIntent(event, {
      open, active, query: state.query, search: state.search, chosen: multiple ? state.chosen.length : 0, rtl: isRtl(),
      atStart: input.selectionStart === 0 && input.selectionEnd === 0,
    });
    if (!intent || (intent.type === "close" && state.inline && !state.query)) return;
    event.preventDefault();
    act[intent.type](intent);
  };
  const onClick = (event) => {
    // A label around the control would send its click on to the select.
    if (labels.some((label) => label.contains(root))) event.preventDefault();
    if (input.disabled) return;
    const hit = (selector) => event.target.closest(selector);
    const option = hit("[data-option]");
    if (option) {
      active = Number(option.dataset.option);
      toggleAt(active);
      paintActive();
    } else if (hit("[data-more]")) { state.expanded = true; paint(); }
    else if (hit("[data-chip]")) toggleAt(Number(hit("[data-chip]").dataset.chip));
    else if (hit("[data-all]")) { commit(chooseAll(state.options, state.chosen, found(), state.max)); status.textContent = count.textContent; }
    else if (hit("[data-clear]")) { commit(clearAll(state.options, state.chosen)); status.textContent = count.textContent; }
    else if (hit(".simt-select__toggle")) { input.focus(); if (open) act.close(); else if (!open) act.open({ pointer: true }); }
    else if (hit(".simt-select__field")) { input.focus(); if (open && !multiple && !state.search) act.close(); else if (!open) act.open({ pointer: true }); }
  };
  // Focus stays in the input while a pointer works the list, so nothing blurs it.
  const onPointerDown = (event) => { if (event.target !== input && event.target !== select) event.preventDefault(); };
  const onPointerMove = (event) => {
    const option = event.target.closest("[data-option]");
    const index = option && !option.hasAttribute("aria-disabled") ? Number(option.dataset.option) : -1;
    if (index === active || event.pointerType === "touch") return;
    active = index;
    paintActive();
  };
  const onInput = (event) => {
    if (event.target !== input) return;
    event.stopPropagation();
    // A closed single select shows its choice; what is typed there starts a search.
    setQuery(multiple || open ? input.value : (event.data ?? ""));
    setOpen(true);
    active = stepOption(state.options, found(), -1, 1);
    paintActive(true);
    paint();
  };
  // The search text is not the value: only the select's own events reach the form.
  const onInputChange = (event) => { if (event.target === input) event.stopPropagation(); };
  const onFocusOut = (event) => { if (!root.contains(event.relatedTarget)) act.close(); };
  const onOutside = (event) => { if (open && !root.contains(event.target) && !labels.some((label) => label.contains(event.target))) act.close(); };
  const onSelect = () => { readChosen(); paint(); };
  const onReset = () => view.setTimeout(() => { state.chosen = []; onSelect(); });
  const syncState = () => {
    const disabled = select.matches(":disabled");
    state.disabled = disabled;
    state.pending = select.getAttribute("aria-busy") === "true";
    input.disabled = toggle.disabled = disabled;
    if (disabled) setOpen(false);
    const invalid = select.getAttribute("aria-invalid") === "true";
    root.toggleAttribute("data-disabled", disabled);
    root.toggleAttribute("data-invalid", invalid);
    root.setAttribute("aria-busy", String(state.pending));
    input.setAttribute("aria-invalid", String(invalid));
    if (select.required) input.setAttribute("aria-required", "true");
    else input.removeAttribute("aria-required");
  };
  const toInput = () => input.focus();

  const observer = new view.MutationObserver((records) => {
    if (records.some(({ type, target }) => type === "childList" || target !== select)) {
      const values = state.chosen.map((index) => state.options[index].value);
      state.options = readOptions(select);
      state.chosen = values.map((value) => state.options.findIndex((option) => option.value === value)).filter((index) => index >= 0);
      readChosen();
      syncState();
      paintList();
    } else syncState();
    paint();
  });
  observer.observe(select, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "label", "value", "required", "aria-invalid", "aria-busy", "data-description"] });

  const listeners = [
    [root, "keydown", onKey], [root, "click", onClick], [root, "mousedown", onPointerDown], [list, "pointermove", onPointerMove],
    [root, "input", onInput], [root, "change", onInputChange], [root, "focusout", onFocusOut], [document, "pointerdown", onOutside],
    [select, "change", onSelect], [select, "focus", toInput], [document, "reset", (event) => { if (event.target === select.form) onReset(); }],
  ];
  listeners.forEach(([target, type, listener]) => target.addEventListener(type, listener));
  syncState();
  paint();

  const cleanup = () => {
    if (!bound.has(select)) return;
    bound.delete(select);
    observer.disconnect();
    stopPlacing();
    listeners.forEach(([target, type, listener]) => target.removeEventListener(type, listener));
    labels.forEach((label) => { if (label.htmlFor) label.htmlFor = select.id; });
    select.classList.remove("simt-select__native");
    select.tabIndex = kept.tabIndex;
    if (kept.hidden === null) select.removeAttribute("aria-hidden");
    else select.setAttribute("aria-hidden", kept.hidden);
    root.replaceWith(select);
  };
  bound.set(select, { cleanup, sync: onSelect });
  return cleanup;
}
