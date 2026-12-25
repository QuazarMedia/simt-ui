import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import less from 'less';
import { generatedOutputs } from './build.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputs = generatedOutputs();
const familyPages = [...outputs].filter(([path]) => /(^|\/)gallery\/[a-z]+\/index\.html$/.test(path));
// A card is split at the next card rather than matched to a closing tag, because
// a live specimen can hold an article of its own.
const cardsOf = (page) => page.split('<article class="gallery-card').slice(1);
const idOf = (card) => card.match(/data-component="([^"]+)"/)[1];

// The sheets that style crafted components, as the asset build compiles them, and
// their selectors. web-ui's own sheet quotes with ", which is the same selector.
const craftCss = (
  await Promise.all(
    ['craft', 'components', 'instruments', 'select'].map(async (name) => {
      const entry = resolve(root, `styles/sheets/${name}.less`);
      return (await less.render(readFileSync(entry, 'utf8'), { filename: entry, paths: [resolve(root, 'styles')], javascriptEnabled: true })).css;
    }),
  )
)
  .join('\n')
  .replaceAll('"', "'");
const selectors = [...craftCss.matchAll(/([^{};]+)\{/g)].map(([, text]) => text.trim()).filter((text) => !text.startsWith('@'));
const declared = new Set([...(outputs.get('tokens.css') ?? '').matchAll(/(--[a-z0-9-]+)\s*:/g)].map(([, name]) => name));

// A frozen state's picture is the specimen's markup with data-state on the
// element the state belongs to. Its own picture is a rule of the craft sheet that
// names that element's class and that state, so the live answer and the frozen
// one are the same rule.
function styledState(markup, state) {
  const owners = [...markup.matchAll(new RegExp(`class="([^"]+)"[^>]*data-state="${state}"`, 'g'))].map(([, classes]) => classes.split(/\s+/));
  return owners.some((classes) =>
    classes.some((name) => selectors.some((text) => new RegExp(`\\.${name}(?![\\w-])`).test(text) && text.includes(`[data-state='${state}']`))),
  );
}
// What a picture shows once the state marker and the specimen-scoped names are
// set aside: two states whose markup is the same differ only by their rules.
const neutral = (markup) =>
  markup
    .replace(/ data-state="[a-z]+"/g, '')
    .replace(/ (id|for|name|aria-controls|aria-labelledby|aria-describedby|aria-label)="[^"]*"/g, '')
    .replace(/\s+/g, ' ');

// A card lists the states its component declares, and each one has to look
// different from every other: two identical pictures under two state names is a
// card claiming a treatment it cannot show. Drawn states are compared as
// drawings; a live specimen's frozen states are compared as markup, and where two
// share markup, every one of them but one must carry a rule of its own.
test('every state a gallery card shows is a different picture', () => {
  assert(familyPages.length >= 18, `only ${familyPages.length} gallery family pages`);
  let cards = 0;
  for (const [path, page] of familyPages)
    for (const card of cardsOf(page)) {
      const id = idOf(card);
      const drawings = [...card.matchAll(/<figure class="gallery-state">\s*(<svg[\s\S]*?<\/svg>)\s*<figcaption><code>([a-z]+)<\/code>/g)].map(
        ([, svg, state]) => [state, svg.replace(/aria-label="[^"]*"/, '').replace(/\s+/g, ' ')],
      );
      const frozen = [
        ...card.matchAll(/<figure class="gallery-state">\s*<div class="gallery-specimen"[^>]*>([\s\S]*?)<\/div>\s*<figcaption><code>([a-z]+)<\/code>/g),
      ].map(([, markup, state]) => [state, markup]);
      assert(drawings.length + frozen.length > 0, `${path}: ${id} shows no state`);
      const seen = new Map();
      for (const [state, svg] of drawings) {
        assert(!seen.has(svg), `${path}: ${id} draws ${state} the same as ${seen.get(svg)}`);
        seen.set(svg, state);
      }
      const groups = new Map();
      for (const [state, markup] of frozen) {
        const key = neutral(markup);
        groups.set(key, [...(groups.get(key) ?? []), [state, styledState(markup, state)]]);
      }
      for (const group of groups.values()) {
        const unstyled = group.filter(([, styled]) => !styled).map(([state]) => state);
        assert(unstyled.length <= 1, `${path}: ${id} shows ${unstyled.join(' and ')} as one picture`);
      }
      cards += 1;
    }
  assert(cards > 0);
});

// An edition with component craft shows every crafted web component live, with
// every state it declares frozen beside it; the instruments keep their drawings.
test('every crafted web component is shown live in every state it declares', () => {
  const instruments = ['compassDial', 'targetMarker', 'watchActionCapsule'];
  const { components } = JSON.parse(outputs.get('components.json'));
  const crafts = new Set(components.filter((component) => component.craft).map((component) => component.id));
  const live = new Set();
  for (const [path, page] of familyPages.filter(([p]) => !p.startsWith('v/')))
    for (const card of cardsOf(page)) {
      const id = idOf(card);
      if (instruments.includes(id)) {
        assert(!card.includes('gallery-live-stage'), `${path}: ${id} is an instrument and keeps its drawing`);
        continue;
      }
      assert(card.includes('class="gallery-live-stage"'), `${path}: ${id} has no live specimen`);
      assert.equal(card.includes('class="gallery-craft"'), crafts.has(id), `${path}: ${id} craft table does not match its registry entry`);
      assert(!/<svg class="gallery-drawing"/.test(card), `${path}: ${id} still draws a schematic`);
      live.add(id);
    }
  assert.equal(live.size, 32);
});

// The drawings that remain paint published roles: an unpublished name is a
// declaration the browser drops, and an SVG fill then falls back to black.
test('every colour a gallery drawing paints is a published variable', () => {
  assert(declared.size > 50, 'tokens stylesheet not found in the build outputs');
  for (const [path, page] of familyPages.filter(([p]) => !p.startsWith('v/')))
    for (const [svg] of page.matchAll(/<svg class="gallery-drawing"[\s\S]*?<\/svg>/g))
      for (const [, name] of svg.matchAll(/var\((--[a-z0-9-]+)\)/g)) assert(declared.has(name), `${path}: a drawing paints ${name}`);
});
