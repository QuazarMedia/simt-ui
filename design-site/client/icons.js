import { drawing, isStatus, svgFile } from './icon-svg.js';
import { copyText, notify } from './shared.js';
import { revealCopyButtons } from './snippets.js';

// The Icons page. The list reads without script. This module turns its tiles
// into buttons, adds search, state and size, and opens the panel for one icon.
// icons.json is fetched once, on the first need of another state or the panel.

const FAILED = 'The icons could not load. Check the connection and try again.';
const FILE_SUFFIX = { rest: '', selected: '-selected', status: '-status' };

const normalise = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

function loader(url) {
  let pending = null;
  return () =>
    (pending ??= fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        return response.json();
      })
      .then((set) => ({ ...set, byName: new Map(set.icons.map((entry) => [entry.name, entry])) }))
      .catch((error) => {
        pending = null;
        throw error;
      }));
}

const draw = (svg, set, entry, state) => {
  svg.innerHTML = drawing(entry[state], isStatus(state) ? set.status : null);
};

function panel(dialog) {
  const part = (name) => dialog.querySelector(`[data-panel-${name}]`);
  const drawings = [...dialog.querySelectorAll('[data-panel-drawing]')];
  const choices = [...dialog.querySelectorAll('[data-panel-state]')];
  const said = part('said');
  const say = (message) => {
    said.textContent = message;
  };
  let set;
  let entry;
  let state;
  let opener;
  const show = (next) => {
    state = next;
    for (const svg of drawings) draw(svg, set, entry, state);
    for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.dataset.panelState === state));
    dialog.dataset.state = state;
    say('');
  };
  for (const choice of choices) choice.addEventListener('click', () => show(choice.dataset.panelState));
  const actions = {
    svg: () => copyText(svgFile(set, entry, state), `${entry.name} SVG`, say),
    paths: () => copyText([...entry[state].paths, ...entry[state].dots].join('\n'), `${entry.name} paths`, say),
    download: () => {
      const href = URL.createObjectURL(new Blob([svgFile(set, entry, state)], { type: 'image/svg+xml' }));
      Object.assign(document.createElement('a'), { href, download: `${entry.name}${FILE_SUFFIX[state]}.svg` }).click();
      URL.revokeObjectURL(href);
    },
  };
  dialog.addEventListener('click', (event) => actions[event.target.closest('[data-panel-action]')?.dataset.panelAction]?.());
  // Safari does not focus a clicked button, so focus is handed back by name.
  dialog.addEventListener('close', () => opener?.focus());
  return (nextSet, name, initial, from) => {
    set = nextSet;
    entry = set.byName.get(name);
    opener = from;
    part('name').textContent = entry.name;
    part('aliases').textContent = entry.aliases.join(', ');
    part('aliases').parentElement.hidden = entry.aliases.length === 0;
    part('mirror').textContent = entry.mirror ? 'Mirrors' : 'Does not mirror';
    dialog.toggleAttribute('data-mirror', Boolean(entry.mirror));
    for (const choice of choices) draw(choice.querySelector('svg'), set, entry, choice.dataset.panelState);
    show(initial);
    dialog.showModal();
  };
}

export function init() {
  const page = document.querySelector('[data-icons-page]');
  const part = (name) => page.querySelector(`[data-icons-${name}]`);
  const list = part('list');
  const toolbar = part('toolbar');
  const search = part('search');
  const size = part('size');
  const count = part('count');
  const empty = part('empty');
  const load = loader(page.dataset.json);
  const open = panel(part('panel'));
  const tiles = [...list.children].map((item) => {
    const button = Object.assign(document.createElement('button'), { type: 'button' });
    button.append(...item.childNodes);
    item.append(button);
    return { item, button, name: button.textContent, svg: button.firstElementChild, keys: [normalise(button.textContent), ...(item.dataset.a?.split(' ') ?? [])] };
  });
  list.classList.add('is-live');

  const chosenState = () => toolbar.querySelector('input[name="icons-state"]:checked').value;
  let drawn = 'rest';
  const redraw = async () => {
    const state = chosenState();
    if (state === drawn) return;
    try {
      const set = await load();
      if (state !== chosenState()) return;
      for (const { name, svg } of tiles) draw(svg, set, set.byName.get(name), state);
      drawn = state;
      list.dataset.state = state;
    } catch {
      toolbar.querySelector(`input[value="${drawn}"]`).checked = true;
      notify(FAILED);
    }
  };
  toolbar.addEventListener('change', (event) => {
    if (event.target.name === 'icons-state') redraw();
  });

  list.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    try {
      open(await load(), button.textContent, chosenState(), button);
    } catch {
      notify(FAILED);
    }
  });

  const filter = () => {
    const query = normalise(search.value);
    let shown = 0;
    for (const { item, keys } of tiles) {
      item.hidden = !keys.some((key) => key.includes(query));
      if (!item.hidden) shown += 1;
    }
    count.textContent = query ? `${shown} of ${tiles.length} icons match` : `${tiles.length} icons`;
    empty.hidden = shown > 0;
  };
  search.addEventListener('input', filter);
  part('reset').addEventListener('click', () => {
    search.value = '';
    filter();
    search.focus();
  });

  const resize = () => {
    list.style.setProperty('--icon-size', `${size.value}px`);
    list.toggleAttribute('data-small', Number(size.value) < Number(list.dataset.smallBelow));
    part('size-value').textContent = `${size.value} px`;
  };
  size.addEventListener('input', resize);

  toolbar.hidden = false;
  revealCopyButtons(page);
  // A browser may restore the fields on a return visit, so the list follows them.
  filter();
  resize();
  redraw();
}
