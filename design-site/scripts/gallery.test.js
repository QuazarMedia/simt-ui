import assert from 'node:assert/strict';
import test from 'node:test';
import { generatedOutputs } from './build.js';

const outputs = generatedOutputs();
const familyPages = [...outputs].filter(([path]) => /(^|\/)gallery\/[a-z]+\/index\.html$/.test(path));

// A card lists the states its component declares, and each drawn state has to
// look different from every other one: two identical pictures under two state
// names is a card claiming a treatment it cannot show. gallery.js has said a gate
// compares the published drawings; this is that gate, over every edition.
test('every state a gallery card draws is a different picture', () => {
  assert(familyPages.length >= 18, `only ${familyPages.length} gallery family pages`);
  let cards = 0;
  for (const [path, page] of familyPages)
    for (const [card] of page.matchAll(/<article class="gallery-card"[\s\S]*?<\/article>/g)) {
      const id = card.match(/data-component="([^"]+)"/)[1];
      const drawings = [...card.matchAll(/<figure class="gallery-state">\s*(<svg[\s\S]*?<\/svg>)\s*<figcaption><code>([a-z]+)<\/code>/g)].map(
        ([, svg, state]) => [state, svg.replace(/aria-label="[^"]*"/, '').replace(/\s+/g, ' ')],
      );
      assert(drawings.length > 0, `${path}: ${id} draws no state`);
      const seen = new Map();
      for (const [state, svg] of drawings) {
        assert(!seen.has(svg), `${path}: ${id} draws ${state} the same as ${seen.get(svg)}`);
        seen.set(svg, state);
      }
      cards += 1;
    }
  assert(cards > 0);
});

// The living components draw on translucent glass over the field, and the build
// would happily emit a paint name no profile publishes: the declaration is then
// dropped and the shape paints black. Every var() a 2.5.0 drawing names must be
// one the tokens stylesheet declares.
test('every colour a living component draws is a published variable', () => {
  const tokens = outputs.get('tokens.css') ?? '';
  const declared = new Set([...tokens.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(([, name]) => name));
  assert(declared.size > 50, 'tokens stylesheet not found in the build outputs');
  const living = ['glassPanel', 'commandDock', 'reorderableRow', 'liveCapsule', 'completionMark', 'liveBadge', 'readoutTicker'];
  const seen = new Set();
  for (const [path, page] of familyPages.filter(([p]) => !p.startsWith('v/2.4.0') && !p.startsWith('v/2.3.0')))
    for (const [card] of page.matchAll(/<article class="gallery-card"[\s\S]*?<\/article>/g)) {
      const id = card.match(/data-component="([^"]+)"/)[1];
      if (!living.includes(id)) continue;
      seen.add(id);
      for (const [, name] of card.matchAll(/var\((--[a-z0-9-]+)\)/g)) assert(declared.has(name), `${path}: ${id} paints ${name}`);
    }
  assert.deepEqual([...seen].sort(), [...living].sort());
});
