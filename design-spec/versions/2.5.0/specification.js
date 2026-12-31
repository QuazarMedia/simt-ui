import * as published from '../2.4.0/specification.js';
import { EASING_PURPOSES, motionMotifs } from './motion.js';
import { gradients, metrics, shadows, themeProfiles } from './tokens.js';
import { earconLength, earcons, formFactors, haptics, materialRecords, overshoot, settleMs, springs } from './living.js';
import { componentCraft, craftChanges, craftLayers, craftLimits } from './living/craft.js';
import { themeProfiles as publishedProfiles } from '../2.4.0/tokens.js';
import { COMPONENT_STATES, componentApplicability, componentRegistry } from './components.js';
import { currentRuleId, retired } from './retired.js';

// SIMT Design 2.5.0: the 2.4.0 specification, read from the frozen edition, and
// the changes this release makes to it, written as changes.
//
// A release used to be a full copy of the one before, which made a new edition
// a 1,300-line file in which the four rules that moved could not be told from
// the three hundred that did not. Here the published edition is the base and
// this module is the delta: the rules it rewrites, the table it extends and the
// release record. Everything not named below is 2.4.0's, byte for byte, because
// it is 2.4.0's object.
export { releasePath, sources, provenance } from '../2.4.0/specification.js';
export { currentRuleId, retired } from './retired.js';

const before = new Map(
  published.pages.flatMap((page) => page.sections.flatMap((section) => section.rules.map((rule) => [rule.id, rule]))),
);
const FIRST_SENTENCE = /^[^.]*\./;
const { webPage, webApp } = metrics.delivery;

// The delivery budgets are numbers now (S02), and the two rules that state them
// render their first sentence from those numbers. The wording is 2.4.0's, so
// neither rule is revised: what changed is where the figure is written.
const deliveryBudget = {
  P09: `Target ≤${webPage.initialJsGzipKiB}KiB gzip initial JavaScript, ≤${webPage.cssGzipKiB}KiB gzip CSS, ≤${webPage.initialFontKiB}KiB initial font files and ≤${webPage.initialHeroMediaKiB}KiB initial hero media.`,
  A11: `Target ≤${webApp.initialJsGzipKiB}KiB gzip initial app JavaScript excluding the deferred map engine, ≤${webApp.cssGzipKiB}KiB gzip shared CSS and ≤${webApp.initialFontKiB}KiB initial fonts.`,
};

const P13 = before.get('P13');
// One FAQ answer cited C28 and the release before this one.
export const faqs = published.faqs.map(([question, answer]) => [
  question,
  answer.replace('(including v2.4.0 spatial continuity under C28, ', '(including the motifs under C31, '),
]);
if (faqs.some(([, answer]) => /\b(C28|P12|M16)\b/.test(answer))) throw new Error('A 2.5.0 FAQ answer cites a retired rule.');

const [C22, C31] = [before.get('C22'), before.get('C31')];

// Component craft (plan 0004). 2.4.0 described a hover as a tonal lift and a
// press as an inset tone, which left a component nothing to do but change
// colour; each now names the layers it moves and the motif that times them
// (C42, C43). The behaviour column is 2.4.0's.
const treated = published.STATE_TREATMENTS;
export const STATE_TREATMENTS = {
  ...treated,
  hover: ['Light, and depth where the control stands alone: it rises 2px on its own layer as its glow resolves (surfaceLift, C43); layout never moves', treated.hover[1]],
  pressed: ['Sinks to 98% and 1px in the frame contact lands, and its glow halves (contactPress); layout never moves', treated.pressed[1]],
  focus: ['2px Gold ring that lands from 106% (focusLand) + dark separation, 3px offset', treated.focus[1]],
};

// Every rule this release rewrites, keyed by ID. `kind` is the release record's
// answer to the question a reviewer asks of a revised rule (S04): did the
// requirement move, or only its words?
const edits = {
  // 2.4.0 named three families from elsewhere, one of them for Arabic alone.
  // The SIMT pair replaces them, and each of the two carries its own Arabic.
  C07: {
    kind: 'normative',
    requirement: before
      .get('C07')
      .requirement.replace(
        FIRST_SENTENCE,
        'Use Simt Display from about 24px up, for titles and large instrument readings, Simt Text below that, including web reading and form text, and native system body type on Android. Both families carry their own Arabic, so Arabic roles use the same two.',
      ),
  },
  // Daylight kept only lines, so the hero's focal object and every specimen sat
  // on a flat page; it now runs the nebula at half strength (L02). The living
  // layer (plan 0003) adds aurora and glint as light jobs and replaces "one
  // ambient motion" with the form factor's ambient budget (C40).
  C27: {
    kind: 'normative',
    requirement:
      "Use only the published gradient and shadow tokens, each for its stated job: field for root depth, nebula for one atmospheric field, aurora for the one ambient field of a hero, corona and accretion for the single focal object, horizon for 1–2 px light lines, rim for the border light of the focal or selected surface, glint for the one specular sweep of a focal or glass surface, sheen for the sweep of the one primary action under a pointer (C43), lantern for the light a fine pointer carries across a record or glass surface (C44), action for the one primary action and spectrum for the brand signature. A screen has at most one corona, one accretion ring, one nebula or aurora, one glint or sheen and one lantern at a time. Light carries depth and focus, never status, selection or the only boundary, and text never takes a gradient fill. In Full tier a screen spends its form factor's ambient budget (C40): the focal object's accretion disc revolves once every 40–90 s about the core, the aurora drifts (auroraFlow) with a period of at least 40 s, and sky drift (C11) counts against the same budget. A focal object may also come into being once as its page arrives (originBloom), from its core outward; that entrance is not ambient, spends no budget and never replays on its own. Every other light is static unless a person moves it, as a sheen crossing under the pointer or a lantern following it — including the accretion ring itself, because a boundary that moves stops being a boundary. Deep Space uses the whole grammar. Daylight keeps horizon, spectrum, glint and sheen, and runs the nebula, the aurora and the lantern at half their stop alpha, so on a light page they read as a dawn haze; astronomy red and watch ambient use none. A gradient token a profile does not run resolves to no gradient, so the element falls back to its flat role color instead of borrowing another profile's light.",
    acceptance:
      'Every gradient and shadow in code resolves to a token name and its published geometry. Text over a gradient passes against every stop as an opaque pair. Removing all light leaves hierarchy, selection and boundaries intact. An ambient light moves only `rotate` or `transform`, never a length; every ambient light pauses off screen and in a hidden page, and no screen runs more ambient motions than its budget allows. Forced colors and astronomy red replace light with solid system or semantic borders. In Daylight every text and accent role clears 4.5:1 on each nebula and aurora stop composited over the background.',
  },
  // C06 let each surface change profile its own way, so only this site revealed
  // it; profileShift is now how every one does. Its acceptance also asked for a
  // dark label on Daylight's action, which the deeper fill replaces with a white
  // one: the role decides, and C05 measures it.
  C06: {
    kind: 'normative',
    requirement: `${before.get('C06').requirement} Every surface that offers a profile control changes profile through profileShift (C31) by default: in Full the new profile grows in a circle from the control that chose it.`,
    acceptance: before
      .get('C06')
      .acceptance.replace(
        'Dark controls use dark on-action text; the existing Daylight Ember requires dark text, not assumed white. Test astronomy text on its action fill.',
        'A label on the action fill takes the profile’s on-action role, never an assumed dark or white, and is tested on that fill in every profile. A chosen profile starts its circle at the control’s centre and covers the window; Reduced cross-resolves with nothing growing, and Static applies it at once.',
      ),
  },
  // C13 named the native controls and drew neither select, so each product drew
  // its own and none was a form control.
  C13: {
    kind: 'normative',
    requirement: `${before.get('C13').requirement} To choose one, offer a segmented control for two to four short options and a select past that: a native select drawn as a field that reads its choice, over a list that closes on a choice. To choose several, offer chips when every option fits in view; past that use a multi-select: a native multiple select drawn as a field that names what is chosen, over a list that filters and stays open while the person chooses. Each option keeps one star, which lights in the list, on its chip and in the field’s sigil, where the chosen stars join. The sigil is the field’s open control: it turns half a circle as the list opens and back as it closes. On the web and the phone a switch is a 52 by 32 track whose thumb is a six-blade shutter, closed off and open on: turning it on carries the thumb across, opens the shutter and lets the action colour fill the track from it like light. The heart of the open shutter is gold in Deep Space and the action colour in Daylight and astronomy red.`,
    acceptance: `${before.get('C13').acceptance} A select, single or multiple, submits, resets and validates as its native select, which remains with JavaScript off. In a multi-select every choice can be removed from the field, by pointer and by key; the count and any limit are stated in text; a check marks each chosen option, so neither the star nor its colour carries meaning alone. With colour and light removed, a switch still reads off or on by the side of its thumb and the closed or open shutter.`,
  },
  // C22 said IDs are stable and not what retiring one means. 2.3.0 freed C28 and
  // 2.4.0 issued it again with another meaning; this closes that door.
  C22: {
    kind: 'normative',
    requirement: C22.requirement.replace(
      'Stable rule IDs and section URLs are public contracts, and each part publishes',
      'Stable rule IDs and section URLs are public contracts: a retired rule keeps its address as a tombstone that names the rule now holding its requirement, and its ID is never issued again. Each part publishes',
    ),
    acceptance: `${C22.acceptance} Every retired ID resolves to its tombstone and appears in no later rule set.`,
  },
  // C25 named Lucide or the native library, so each product wore another family.
  // The set in simt-icons/ replaces them: one drawing, its selected state and
  // the status dot's meaning. The images and diagrams clause is 2.4.0's.
  C25: {
    kind: 'normative',
    requirement: before
      .get('C25')
      .requirement.replace(
        /^.*(?=Images show )/,
        'Use SIMT Icons, one family on every platform, drawn for SIMT: one light line on a 24 unit grid that comes round without closing and turns inward to become a part of the icon, and points whose sides curve inward. Standard marks are 20–24px/dp with a 1.25 unit line, and 1.65 below 20; the target remains 44px/48dp. Selecting an icon closes its line and tints it in the action role. The status dot appears only for unread, live or online, in the role that means it. A concept the set lacks is drawn in the same way and added to it, never taken from another family, and a product that still wears another family changes a whole surface at a time. ',
      ),
    acceptance: before
      .get('C25')
      .acceptance.replace(
        'Mirror navigational arrows only.',
        'Selection and status are also exposed as state or text, never by the drawing alone. Mirror navigational arrows only.',
      )
      .replace('No duplicate icon font', 'No surface mixes two icon families, and no duplicate icon font'),
  },
  // C28's two general clauses bind every motif, not only apertureMorph, and a
  // motif may now name the spring and the senses it is felt with (C36, C38).
  C31: {
    kind: 'normative',
    requirement: C31.requirement.replace(
      'A change with no motif does not animate.',
      'A change with no motif does not animate. No motif blocks input: a person can act or go back mid-transition, and the change settles at once without trapping focus. A motif may name a published spring for its Full tier (C36) and the haptic and earcon it is felt with (C38); a port that has the sense plays it with the motif and never without it.',
    ),
    acceptance: C31.acceptance
      .replace('A port reproduces', 'A navigation morphs at most one focal anchor (apertureMorph). A port reproduces')
      .replace(
        'none loops or repeats to hold attention: stale data dims and gains a label.',
        'none loops or repeats to hold attention: an ambient motif runs only within its screen’s ambient budget (C40), and stale data dims and gains a label.',
      ),
  },
  // One blur and an 88% header were the only translucency 2.4.0 allowed. The
  // materials (C37) make translucency provable, so the budget moves to them.
  C10: {
    kind: 'normative',
    requirement:
      'Use opaque Hull for reading and work. A panel, sheet or dialog may carry a horizon top light inset from its corners; only the focal or selected surface adds a rim border, which is the answer C27 gives. A surface over moving content or imagery takes a published material (C37) instead of an ad-hoc translucency: frost for the header and contextual chrome, glass for a floating capsule, dock, control or sheet over a map or photo, and veil for a scrim. Each is tinted with the surface role its material names, never with a colour of its own and never under its measured floor. A screen spends at most the backdrop-blur regions its form factor’s budget allows (C40), each the size of its own surface at its material’s published radius, and drops them when measured costly. Borders establish hierarchy before light.',
    acceptance:
      'The screen remains legible with blur unsupported or disabled, under reduced transparency, in astronomy red and on the watch, where every material resolves to its opaque role. No live blur behind scrolling long copy, no dialog inside a blurred sheet, no animated blur radius and no full-screen animated haze. Top light never touches a rounded corner at full intensity.',
  },
  // Three durations and a curve said how long; a spring says how heavy (C36).
  C17: {
    kind: 'normative',
    requirement: before
      .get('C17')
      .requirement.replace(
        'and the curve published for the part (C30).',
        'and the curve published for the part (C30), or the published spring a motif names (C36), which settles within twice the duration it stands in for.',
      )
      .replace('Reduced removes spatial travel and ambient loops;', 'Reduced removes spatial travel, springs, parallax, particles and ambient loops;'),
  },
  // C18 allowed transform and opacity and nothing else, which ruled out the one
  // reveal a profile change wants and every specular light. Two properties are
  // added where a compositor can carry them, and no further.
  C18: {
    kind: 'normative',
    requirement: before
      .get('C18')
      .requirement.replace(
        'Animate transform/opacity for transitional UI, avoiding width/height/blur animation.',
        'Animate compositor properties for transitional UI: transform (with its individual translate, rotate and scale) and opacity on any element, and clip-path with a circle() or inset() shape or filter with brightness() or saturate() only on an isolated layer or a view-transition snapshot, and only where the motif lists them. Never animate width, height, position offsets, a blur radius, box-shadow or a background, except the block size of a disclosure’s own panel, which expandReveal alone animates so the content below makes room; a glow or a shadow changes by the opacity of its own layer (C42).',
      ),
    // Component craft (plan 0004): a panel that snapped open moved everything
    // below it in one frame, which is the jump C18 exists to prevent.
    acceptance: `${before.get('C18').acceptance} Only expandReveal moves a length, and only its own panel’s block size.`,
  },
  P05: {
    kind: 'normative',
    title: 'Atlas and live figures',
    requirement:
      "Draw the hero atlas and every live specimen (a dial, a theme or token studio) as inline SVG or a pre-rendered image with native HTML controls, hydrated on interaction or visibility, never with a canvas runtime or a heavy bundle on first load. Pair the atlas with a nearby text list of representative records. If a figure is interactive, native buttons select a record and show a labeled detail region, and the same selection shows in the text and the figure; map controls must have real meaning. Resolve every surface through the active profile's custom properties and label illustrative data (C21).",
    acceptance:
      'With JavaScript disabled or in reduced motion, every figure remains a complete labeled diagram with its summary. Selection is visible by label and shape. Controls meet 44px targets and full keyboard and touch operation, with CLS = 0 and INP ≤200ms in every supported profile. Decorative geography is marked schematic; exact private coordinates never enter the illustration.',
  },
  M13: {
    kind: 'normative',
    title: 'Lifecycle, memory & drawing',
    requirement:
      'Cache static drawing (dial geometry, star layers (C11) and gradients) with Modifier.drawWithCache or a render node, compose with stable models, and allocate no Path, Paint or Brush per frame. Subscribe to sensor presentation only for the active lifecycle; release hidden map and media resources. Reduce cosmetic work first under battery saver or thermal pressure: an optional Full-tier AGSL shader for the focal nebula caps its cadence, suspends off screen and falls back to the static gradient (C17). Persistent recording follows its explicit service contract and does not depend on a visible composable.',
    acceptance:
      'Repeated tool and sheet navigation does not grow retained allocations. A GPU trace of a 30-second compass rotation shows no per-frame Path or Paint allocation and no recomposition of the static ring (graphicsLayer rotationZ only), and battery saver shows the static fallback. Background/foreground and process death preserve only the intended durable state. Red/Reduced/Static do not affect saved data or task availability.',
  },
  // P10 restated C27's ambient motion in its own words; it now cites it.
  P10: {
    kind: 'editorial',
    requirement: before
      .get('P10')
      .requirement.replace(
        'At most one optional compositor-only ambient hero motion in Full; stop it when out of view or page hidden.',
        'The hero’s one ambient motion (C27) is optional; where it runs, it runs on the compositor in Full only and stops when out of view or the page is hidden.',
      ),
  },
  // C32 joined paint isolation and prefetch in one run-on sentence. Same duties,
  // said one at a time.
  C32: {
    kind: 'editorial',
    requirement:
      'Let work that is not on screen wait. Isolate off-screen sections and rows with content-visibility: auto and a contain-intrinsic-size on the web, or keyed LazyColumn items drawn with drawWithCache natively. Prefetch only on intent (hover, focus or proximity), never under Save-Data or low power, and never with a request that changes state. Break any handler longer than 50ms into tasks that yield.',
    acceptance:
      'Off-screen sections skip their initial paint. Prefetch honors Save-Data and privacy (C21). Handlers yield, so INP stays ≤200ms and a 120Hz display holds its frame rate.',
  },
  C02: {
    kind: 'editorial',
    // The acceptance line named the release number, so C02 read as revised in
    // every release while its meaning never changed (S03).
    acceptance:
      'Each implementation brief names the specification version it targets, platform, applicable rule IDs, owner and any explicit exception with reason, evidence and review date.',
  },
  P09: { requirement: before.get('P09').requirement.replace(FIRST_SENTENCE, deliveryBudget.P09) },
  A11: { requirement: before.get('A11').requirement.replace(FIRST_SENTENCE, deliveryBudget.A11) },
  P13: {
    kind: 'normative',
    // P13 said scroll drives the motion and C31 said which motion, and neither
    // said how a duration becomes a scroll distance, so each page picked one.
    requirement: `${P13.requirement} A motif on a view() timeline spends a range instead of its duration: it settles by 40% of the element’s entry range on its own curve, so nothing is still arriving once 40% of it is in view. On a scroll() timeline it spans the scroller’s whole range.`,
    acceptance: `${P13.acceptance} In Full, an element past 40% of its entry range shows its settled state.`,
  },
};

const RULE_FIELDS = ['title', 'level', 'requirement', 'acceptance'];
const revisions = {};
for (const [id, { kind, ...fields }] of Object.entries(edits)) {
  const rule = before.get(id);
  if (rule === undefined) throw new Error(`2.5.0 edits ${id}, which 2.4.0 does not publish.`);
  const moved = RULE_FIELDS.some((field) => field in fields && fields[field] !== rule[field]);
  // A rewrite that declares no kind is the defect S04 exists to stop, and a kind
  // declared on a rule whose text did not move would badge a rule nobody changed.
  if (moved !== (kind !== undefined))
    throw new Error(
      moved
        ? `2.5.0 rewrites ${id} without saying whether the change is editorial or normative.`
        : `2.5.0 declares ${id} ${kind}, but its text is 2.4.0's.`,
    );
  if (kind !== undefined) revisions[id] = kind;
}

for (const [id, { into }] of Object.entries(retired)) {
  if (!before.has(id)) throw new Error(`2.5.0 retires ${id}, which 2.4.0 does not publish.`);
  if (!before.has(into) || into in retired) throw new Error(`2.5.0 retires ${id} into ${into}, which is not a rule it keeps.`);
  if (id[0] !== into[0]) throw new Error(`2.5.0 retires ${id} into ${into}, in another part: a tombstone shares its successor's page.`);
  if (edits[into]?.kind !== 'normative') throw new Error(`${into} absorbs ${id}, so its requirement moved and it must be revised as normative.`);
}

// A retired ID names its successor wherever the release lists rules: the
// component index and the registry it is generated from.
const successor = currentRuleId;

// The motif table reads every motif in this release's motion.json. A row 2.4.0
// already published is kept as it was; an added motif's duration cell is read off
// a published row with the same role, so the column keeps one vocabulary.
const MOTIF_TABLE = 'Motion motifs';
const motifTable = (table) => {
  const rows = new Map(table.rows.map((row) => [row[0], row]));
  const durationCell = (role) => {
    const sibling = motionMotifs.find((motif) => motif.duration === role && rows.has(motif.id));
    if (sibling === undefined) throw new Error(`No published motif runs the ${role} duration to read its cell from.`);
    return rows.get(sibling.id)[2];
  };
  return {
    ...table,
    rows: motionMotifs.map(
      (motif) =>
        rows.get(motif.id) ?? [
          motif.id,
          motif.job,
          durationCell(motif.duration),
          motif.easing.map((purpose) => EASING_PURPOSES[purpose].label).join(', '),
          motif.tiers.reduced,
        ],
    ),
  };
};
const COMPONENT_TABLE = 'Component index';
// Both component tables are generated from this release's registry. Kept as
// 2.4.0 rendered them, they listed nineteen components and counted opt-outs
// over nineteen while the registry published thirty-three.
const componentTable = (table) => ({
  ...table,
  rows: componentRegistry.map((component) => [component.name, component.rules.map(successor).join(', ')]),
});
const stateMatrixTable = (table) => ({
  ...table,
  rows: Object.entries(COMPONENT_STATES).map(([state, { rules }]) => {
    const reasons = {};
    for (const component of componentRegistry) {
      const reason = componentApplicability[component.id]?.[state];
      if (reason !== undefined) reasons[reason] = (reasons[reason] ?? 0) + 1;
    }
    const optedOut = Object.entries(reasons).map(([reason, count]) => `${count} × ${reason}`).join(', ');
    const [looks, does] = STATE_TREATMENTS[state];
    return [`${state.charAt(0).toUpperCase()}${state.slice(1)} · ${rules.join(', ')}`, looks, does, optedOut || 'every component declares it'];
  }),
});
// The gradient registry and the atmosphere table were generated from 2.4.0's
// gradients; their Profiles column and Daylight row follow this release's (L02).
const strengthLabel = (g) => g.profiles.map((name) => (g.strength?.[name] ? `${name} (half strength)` : name)).join(', ');
// The two light jobs the living layer adds have no 2.4.0 row, so their rows are
// written the way 2.4.0 wrote its own.
const share = (n) => `${Math.round(n * 100)}%`;
const shapeOfLayer = ({ kind, at, radius, angle, from }) =>
  kind === 'radial'
    ? `Radial ${share(radius[0])} × ${share(radius[1])} at ${share(at[0])} ${share(at[1])}`
    : kind === 'conic'
      ? `Conic from ${from}° at ${share(at[0])} ${share(at[1])}`
      : `Linear ${angle}°`;
const stopsOfLayer = (stops) =>
  stops
    .map(([name, alpha, position]) => `${name}${alpha === 1 ? '' : ` ${share(alpha)}`}${position === 0 || position === 1 ? '' : ` @${share(position)}`}`)
    .join(' → ');
// A layered gradient lists its overlays topmost first, then its base, as CSS does.
const layersOf = (g) => [...(g.overlays ?? []), g];
const shapeOf = (g) => layersOf(g).map((layer) => shapeOfLayer(layer.geometry)).join(' over ');
const stopsOf = (g) => layersOf(g).map((layer) => stopsOfLayer(layer.stops)).join(' / ');
const gradientTable = (table) => {
  const rows = new Map(table.rows.map((row) => [row[0], row]));
  return {
    ...table,
    rows: gradients.map((g) => {
      const row = rows.get(`gradient.${g.name}`);
      // A gradient this release redrew is written fresh, as an added one is.
      return row && !g.overlays ? [...row.slice(0, -1), strengthLabel(g)] : [`gradient.${g.name}`, shapeOf(g), stopsOf(g), g.job, strengthLabel(g)];
    }),
  };
};
const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const LIGHT_SUMMARY = `${COUNT_WORDS[gradients.length].replace(/^./, (c) => c.toUpperCase())} gradients and ${COUNT_WORDS[shadows.length]} shadows. Each one is a named instrument, never a texture.`;
const atmosphereTable = (table) => ({
  ...table,
  rows: table.rows.map((row) => (row[0] === 'Daylight' ? ['Daylight', 'Flat background; one half-strength nebula behind the focal object', ...row.slice(2)] : row)),
});
const reviseTable = (table) =>
  ({
    [MOTIF_TABLE]: motifTable,
    [COMPONENT_TABLE]: componentTable,
    'Shared state matrix': stateMatrixTable,
    'Gradient registry': gradientTable,
    'Atmosphere by surface': atmosphereTable,
  })[
    table?.caption
  ]?.(table) ?? table;
const reviseRule = (rule) => {
  if (!(rule.id in edits)) return rule;
  const fields = { ...edits[rule.id] };
  delete fields.kind;
  return { ...rule, ...fields };
};

// The C24 migration note for the Daylight roles, generated from the two token
// editions so it cannot name a value either one does not publish.
const changedDaylight = Object.entries(themeProfiles.daylight).filter(([role, value]) => publishedProfiles.daylight[role] !== value);
if (Object.keys(themeProfiles.daylight).join() !== Object.keys(publishedProfiles.daylight).join())
  throw new Error('2.5.0 changes the Daylight role set; C06 adapters keep one role set across releases.');
// Outside Daylight one role moves: the Deep Space action label. Any other
// difference is a mistake, not a release.
const { onAction: deepSpaceLabel } = themeProfiles.deepSpace;
const { onAction: publishedLabel } = publishedProfiles.deepSpace;
for (const name of Object.keys(themeProfiles)) {
  const expected = name === 'deepSpace' ? { ...publishedProfiles.deepSpace, onAction: deepSpaceLabel } : publishedProfiles[name];
  if (name !== 'daylight' && JSON.stringify(themeProfiles[name]) !== JSON.stringify(expected))
    throw new Error(`2.5.0 changes the ${name} profile beyond the Deep Space action label, the one role it declares.`);
}
const daylightMigration = `Daylight migration (C24): ${changedDaylight
  .map(([role, value]) => `${role} ${publishedProfiles.daylight[role]} → ${value}`)
  .join(', ')}. A product that reads roles needs no change; one that pinned a Daylight value replaces it with the value on the right.`;
const labelMigration = `Deep Space migration (C24): onAction ${publishedLabel} → ${deepSpaceLabel}. No other Deep Space role changes.`;

// Rules this release adds. Each takes the next free ID in its part; a retired
// ID is never one of them (C22).
const rule = (id, title, requirement, acceptance, level = 'must') => ({ id, title, level, requirement, acceptance });
const added = {
  C33: rule(
    'C33',
    'Plain words at the center',
    'Write controls, states, errors and permission requests in the person’s task language; the celestial voice belongs to display copy at the edge. A control’s label is a verb that names its result (“Save route”, not “OK”, “Submit” or “Launch”). A value carries its unit, and a time carries its zone when the person’s may differ. Use sentence case and no exclamation marks. An error says what happened, what is still safe and how to recover (C16) without blaming the person, and no error, permission prompt or destructive confirmation uses metaphor.',
    'Reading only a screen’s controls and status text aloud describes its task. No two controls on one screen share a label but do different things. Every interpolated value is localized with its unit and plural (C20). Error, permission and destructive copy carries no celestial metaphor, and a destructive confirmation names its object and consequence (C12).',
  ),
  A16: rule(
    'A16',
    'Undo before confirm',
    'When an action can be reversed (archive, remove from Saved, leave, dismiss), complete it at once and offer Undo in the status region for at least 6 seconds and until the person’s next action there, instead of asking first. Keep confirmation for what cannot be undone (C12, A09). Undo restores the exact prior state, including position, selection and draft text.',
    'No confirmation dialog guards a reversible action. Undo is a real button reachable by keyboard and announced once (C16), and using it restores the prior server state and focus. A failed Undo says so inline and leaves the item recoverable.',
    'should',
  ),
  C34: rule(
    'C34',
    'One hue per surface ramp',
    'A profile’s surfaces (background, surface, raised and highest) are one ramp in one hue. Every tinted surface, oklch chroma 0.005 or more, sits within 20° of hue of every other, and a neutral surface joins any ramp. Elevation reads through lightness, line and shadow, never through a change of hue: raised sits at least 3 points of oklch lightness from surface. A hue on a surface belongs to a role with a job (C04), never to depth.',
    'For every published profile, the oklch hues of its tinted surface roles span at most 20°, and raised is at least 3 lightness points from surface. Every text and accent role clears C05 on every surface of its profile, so a component moves between surfaces without re-picking a colour.',
  ),
  C35: rule(
    'C35',
    'Charts read without colour',
    'Encode a quantity by position or length before hue, and label each series beside its marks rather than in a distant legend. Categories take the spectrum in its published order, each with a label; an ordered quantity takes one hue stepped in lightness, never the spectrum. A bar or an area starts at zero. Marks and essential gridlines clear 3:1 against their surface (C05), numerals are tabular (C08), and every chart has a table or text equivalent with the same values and units.',
    'With colour removed, every series is still identified and every value still read. The table equivalent and the chart agree to the published precision. A value shown on hover is also reachable by keyboard and touch, and a screen reader hears the chart’s title, summary and table. A live chart follows C18: smoothing never hides a stale point.',
  ),
  // The living layer (plan 0003). Each rule states a duty a port can be held
  // to; the values it spends are in living.json, generated from living/.
  C36: rule(
    'C36',
    'Physical motion',
    'Where a motif names a spring, Full resolves it from the published response and damping ratio and never from a local stiffness: CSS takes the published linear() curve over its settle time, Compose and Android take spring(dampingRatio, stiffness), and SwiftUI takes spring(response:dampingFraction:). A gesture released mid-flight hands its velocity to the spring, so the surface continues rather than restarts, and an interrupted spring retargets from where it is. Only the springs that publish overshoot may spend it, and overshoot never moves text, a boundary or a value being read.',
    'A port’s spring reproduces the published fixture to its precision and settles at the published time. Retargeting mid-flight shows no jump in position or velocity. Reduced and Static replace every spring with their own tier behaviour (C17), and no overshoot crosses a boundary or clips content.',
  ),
  C37: rule(
    'C37',
    'Materials & depth',
    'A surface above other content is one of the published materials: solid for reading and work, frost for chrome over scrolling content, glass for a floating object and veil for a scrim. A material is tinted with the surface role it names at no less than its measured floor, processes its backdrop through the published tone clamp, and carries only the text roles it lists. Depth comes from the published planes: the field, the atmosphere and the focal object may follow a fine pointer or the device’s tilt by at most their share of the budget’s travel (parallaxDrift), and content and floating controls never move with input.',
    'Every material’s carried text clears 4.5:1 over the darkest and the brightest backdrop its clamp lets through, and the floors in living.json reproduce by measurement. Reduced transparency, an unsupported backdrop filter, astronomy red and watch ambient resolve each material to its opaque role. No pressable target drifts with depth, and removing depth changes no meaning (C18).',
  ),
  C38: rule(
    'C38',
    'Touch & sound',
    'Pair a motif with the haptic and the earcon living.json publishes for it, never a local buzz or a sound file. Haptics follow the system setting, fire at most once per published cooldown and never on scroll, hover, focus or a passive update. Sound is off until the person turns it on, never autoplays, follows the device’s silent mode and stays under the published peak level and length. Neither is ever the only signal of a state.',
    'With haptics and sound off, every state still reads on screen and to assistive technology. No haptic repeats within its cooldown, and no earcon exceeds its published level or length or plays a pitch outside its scale. On the web, vibration fires only after user activation on a device that supports it, and audio starts only from a gesture.',
  ),
  C39: rule(
    'C39',
    'Wrist to wall',
    'Lay out by the window’s form factor, read from its available width and never from the device model: watch, phone, foldable, tablet, desktop and wall. Wall also needs a window without a fine pointer, because a desktop window as wide is still a desk. Each class publishes the inputs it must serve, its target size, its type steps and its panes, and a screen serves every input its class lists, including rotary on the wrist and remote focus on the wall. On the web, display, instrument, title and body sizes are fluid between the phone and desktop classes, so type grows with the window instead of jumping at an edge.',
    'A screen resized across every class edge keeps its reading order, task and focus. Each class’s targets meet its published size, a wall focus ring reads at ten feet, and fluid type never falls under the phone class’s minimum or over the desktop class’s maximum (C08).',
  ),
  C40: rule(
    'C40',
    'An aliveness budget',
    'A screen spends life from its form factor’s budget: ambient motions, backdrop-blur regions, particles and parallax travel. Reduced and Static remove ambient motion, particles and parallax; low power removes those and blur; reduced transparency removes blur; a hidden screen spends nothing. An effect the budget does not cover is not drawn, and the focal task is never what the budget is spent instead of (C01).',
    'Counting a screen’s running ambient motions, blur regions, particles and parallax travel never exceeds its class budget after every applicable condition has lowered it. A watch screen spends nothing ambient. With every condition on, the interface is complete, still and opaque.',
  ),
  C41: rule(
    'C41',
    'Any brand, one grammar',
    'A product that is not SIMT adopts the system with one seed colour, and optionally a second for its field, from which themeFromSeed derives its dark, light, astronomy red and ambient profiles with the published role sets. Every derived role’s lightness is solved against every surface of its profile, so the derived theme meets C05 and C34 by construction. A product never hand-tunes a derived role: it changes its seed or records an exception (C24). Anchors, gradients and the star layer resolve through the derived roles.',
    'Re-deriving a product’s theme from its published seed reproduces every role exactly. Every derived text and accent role clears 4.5:1 on every surface of its profile, every action label clears 5:1, and the surface hues of a profile span at most 20°. A neutral seed derives a neutral system.',
  ),
  P14: rule(
    'P14',
    'Pointer physics',
    'On a fine pointer that can hover, and in Full only, a focal or glass surface may answer the pointer once as it arrives with a glint (glintSweep), and a dock or the one primary action may lean toward a pointer within reach (magneticPull) by at most 3px on the snap spring. A coarse pointer, keyboard focus, Reduced and Static get the resting state, and nothing about the task depends on either.',
    'Under (hover: hover) and (pointer: fine), a glint crosses once per arrival and never while the pointer rests, and a leaning target returns to rest when the pointer leaves. Touch, keyboard and Reduced show no glint or lean, the hit area never moves, and INP stays ≤200ms with both running.',
    'should',
  ),
  A17: rule(
    'A17',
    'Direct manipulation',
    'A list a person can reorder is reordered by holding and dragging an item (dragLift), with a keyboard and a menu alternative that move the same item one position at a time. The held item lifts onto the float plane, its neighbours make room on the smooth spring, and the drop lands on the lift spring with the drop haptic (C38). A reorder commits optimistically and offers Undo (A16).',
    'Keyboard reorder (Space to grab, arrows to move, Space to drop, Escape to cancel) reaches every position and announces each one. Drag, keyboard and menu produce the same order. A failed commit restores the previous order and says so inline.',
    'should',
  ),
  M17: rule(
    'M17',
    'Live capsule & device depth',
    'Show an ongoing task (a route, a timer, a recording) as a live capsule in glass on the float plane, which opens in place into its detail (capsuleMorph) at the person’s request and closes on the bouncy spring. The hero field may follow the device’s tilt through the depth planes (parallaxDrift) from the rotation-vector sensor at the UI frame rate, paused under battery saver, Reduced and in the background.',
    'The capsule stays inside the safe area, opens and closes by touch, TalkBack and keyboard, and never opens on its own. Tilt depth stops under battery saver and when the app is hidden, and removing it changes no reading.',
    'should',
  ),
  // Component craft (plan 0004): how a component is built from light, and what
  // each state a person sees does to it. The layers and recipes are in
  // components.json, generated from living/craft.js.
  C42: rule(
    'C42',
    'Layered surfaces',
    'Build an interactive surface as its essential surface (the fill, the label or glyph and the boundary) under light layers from the published stack, each on a layer of its own: glow beneath it; bevel, sheen, rim and lantern above the fill and below the content; and the focus ring outside it. A layer paints one published token for its job (C27) and changes only by its opacity or transform, so no state repaints a shadow, a background or a border (C18). A component’s craft in components.json names its layers, what each paints and what each state does to them.',
    'Hover, press and focus, and every change a component’s craft lists, are reached from rest by changing layer opacity and transform alone, and every change names a motif that lists its property (C31); a state that settles at once may change the surface’s own paint. With every light layer removed, the surface, its label and its boundary are complete and meet C05. Forced colours draws the fill and the boundary in system colours and no light layer; astronomy red and watch ambient run none.',
  ),
  C43: rule(
    'C43',
    'Answer in depth and light',
    'Under a fine pointer that can hover, an enabled control or record answers a hover in light, and a control that stands alone answers in depth as well: it rises 2px on its own layer as its glow or lift layer resolves (surfaceLift), and the one primary action, in a profile that runs the sheen, sweeps it across once (glintSweep). A press sinks it in the frame contact lands and halves its glow (contactPress); release returns it. Keyboard focus lands (focusLand) and then holds still. A row in an aligned list answers in light alone, so the list stays aligned (C14). Nothing a hover shows is needed to finish the task, and a hover never moves the layout, a label or a neighbour.',
    'With a fine pointer, hover, pressed and focus are each distinct from rest and from one another on every component that declares them. A touch or keyboard user reaches every outcome without hover. Reduced keeps each state’s light within the feedback duration and drops the travel; Static applies each state at once. A press held for ten seconds animates nothing further, and the sheen never crosses while the pointer rests.',
  ),
  C44: rule(
    'C44',
    'Light that follows the pointer',
    'A record, a glass surface or a feature card may carry a lantern: the lantern gradient following a fine pointer across it (lanternFollow), with its rim resolving beside its boundary while the pointer is on it. Only the surface under the pointer is lit, so a screen has at most one lantern at a time. A feature card may also tilt toward the pointer by at most 3°, under perspective; its content and its hit area never move with it.',
    'Text over a lantern clears 4.5:1 with the lantern’s brightest stop composited over the surface beneath it, in every profile that runs it. Touch, keyboard, Reduced and Static show no lantern and no tilt, and removing both changes no meaning. The lantern moves at most once per frame and INP stays ≤200ms.',
    'should',
  ),
  P15: rule(
    'P15',
    'Arrival on scroll',
    'Sections and the items inside them arrive once, as they enter the viewport: each rises at most 24px and resolves in opacity on the arrival curve over the context duration, and siblings stagger by 60 to 90ms over at most eight steps, so a long list never keeps arriving (listReveal). The settled state is the static state: content is visible before any script runs, an item that has arrived never leaves again, and a scroll-driven arrival settles as P13 says. A signal marquee may carry names past the reader (marqueeDrift) only within the ambient budget (C40), pausing under a pointer, on focus and off screen.',
    'With JavaScript disabled, and in Reduced or Static, every section shows at once and nothing is hidden. No item waits more than eight steps of stagger, and an arrival never moves content the person is reading or has focused, so CLS stays 0. A marquee in Reduced or Static is one static list.',
    'should',
  ),
  W15: rule(
    'W15',
    'Wrist moments',
    'While the screen is awake, a changed reading rolls to its new value digit by digit (numberRoll), a crown turn snaps to its item on the crown spring with one tick per item (C38), and a completed task resolves as one ring with the confirm haptic (successBloom), never as particles. Ambient shows the settled value with no motion at all (W08).',
    'Numbers roll only in interactive mode and land on the announced value. The crown snaps to the item it released on with one tick per item. Ambient mode shows no motion, plays no haptic and draws no ring.',
    'should',
  ),
};

// The living section's tables, generated from living/ so the page and
// living.json cannot disagree (C22).
const table = (caption, columns, rows) => ({ caption, columns, rows });
const pct = (n) => `${Math.round(n * 100)}%`;
const materialCell = (entry) =>
  entry.backdrop
    ? `${entry.tint} ${pct(entry.alpha)} · blur ${entry.backdrop.blur}px · floor ${pct(entry.floor)}`
    : `${entry.tint}${entry.alpha < 1 ? ` ${pct(entry.alpha)}` : ', opaque'}`;
const notesOf = (earcon) => earcon.notes.map(([degree]) => degree).join(' → ');
const budgetCell = ({ ambientMotions, blurRegions, particles, parallaxPx }) =>
  `${ambientMotions} ambient · ${blurRegions} blur · ${particles} particles · ${parallaxPx}px depth`;
const widthCell = ([min, max]) => (max === null ? `≥${min}` : min === 0 ? `<${max + 1}` : `${min}–${max}`);
const livingTables = [
  table(
    'Springs',
    ['Spring', 'Response · damping', 'Settles', 'Overshoot', 'Job'],
    springs.map((spring) => [
      `spring.${spring.name}`,
      `${spring.response}s · ${spring.dampingRatio}`,
      `${settleMs(spring)}ms, for ${spring.role}`,
      overshoot(spring) === 0 ? 'none' : `${(overshoot(spring) * 100).toFixed(1)}%`,
      spring.job,
    ]),
  ),
  table(
    'Materials',
    ['Material', 'Deep Space', 'Daylight', 'Carries', 'Job'],
    materialRecords().map((record) => [
      `material.${record.name}`,
      materialCell(record.profiles.deepSpace),
      materialCell(record.profiles.daylight),
      record.carries.length > 4 ? 'every role' : record.carries.join(', ') || 'no text',
      record.job,
    ]),
  ),
  table(
    'Haptics',
    ['Haptic', 'Android', 'iOS', 'Web pattern', 'Job'],
    haptics.map((haptic) => [`haptic.${haptic.name}`, haptic.android, haptic.ios, `${haptic.web.join(', ')} ms`, haptic.job]),
  ),
  table(
    'Earcons',
    ['Earcon', 'Notes', 'Length', 'Job'],
    earcons.map((earcon) => [`earcon.${earcon.name}`, `${earcon.wave}: ${notesOf(earcon)}`, `${earconLength(earcon)}ms`, earcon.job]),
  ),
  table(
    'Form factors and budgets',
    ['Class', 'Width', 'Inputs', 'Target', 'Full-tier budget'],
    formFactors.map((entry) => [
      entry.label,
      widthCell(entry.width),
      entry.inputs.join(', '),
      `${entry.target.value} ${entry.target.unit}`,
      budgetCell(entry.budget),
    ]),
  ),
];

// The craft section's tables, generated from living/craft.js so the page and
// components.json cannot disagree (C42).
const CHANGE_WORDS = Object.fromEntries(Object.entries(craftChanges).map(([name, { property }]) => [name, property]));
const answerCell = (changes = []) => changes.map(({ layer, change, motif }) => `${layer} ${change} (${motif})`).join(', ') || '—';
const craftTables = [
  table(
    'Layer stack',
    ['Layer', 'Moves by', 'Job'],
    craftLayers.map((layer) => [`${layer.name}${layer.essential ? ' · essential' : ''}`, layer.moves.join(', '), layer.job]),
  ),
  table(
    'Component craft',
    ['Component', 'Layers', 'Hover', 'Press', 'Focus', 'Selected'],
    componentRegistry
      .filter((component) => component.craft !== null)
      .map(({ name, craft: { layers, answers } }) => [
        name,
        Object.entries(layers).map(([layer, token]) => `${layer}: ${token}`).join(', '),
        answerCell(answers.hover ?? answers.default),
        answerCell(answers.pressed),
        answerCell(answers.focus),
        answerCell(answers.selected),
      ]),
  ),
  table(
    'Craft limits',
    ['Limit', 'Value'],
    Object.entries(craftLimits).map(([name, value]) => [name, Array.isArray(value) ? value.join('–') : String(value)]),
  ),
];
for (const id of Object.keys(componentCraft))
  if (!componentRegistry.some((component) => component.id === id)) throw new Error(`The craft names ${id}, which the registry does not publish.`);
if (Object.values(CHANGE_WORDS).some((property) => !['transform', 'opacity', 'block-size'].includes(property)))
  throw new Error('A craft change spends a property C18 does not allow.');

// Sections this release adds, each after the section it names (R02).
const addedSections = {
  common: [
    {
      after: 'typography',
      id: 'words',
      title: 'Words & pictures',
      summary: 'Literal words at the center; real images and honest charts around them.',
    },
    {
      after: 'components',
      id: 'craft',
      title: 'Craft: depth, light and touch',
      summary: 'Every component is its surface under named layers of light, and every state a person sees moves a layer by a motif.',
      table: craftTables,
    },
    {
      after: 'motion',
      id: 'living',
      title: 'The living layer',
      summary: 'Springs, materials, depth, touch and sound, spent from a budget each form factor publishes, in any brand’s colours.',
      table: livingTables,
    },
  ],
};

// Every section whose rules this release adds to, moves or reorders, with the
// rule IDs it holds in order. A section not named keeps 2.4.0's rules, less any
// it retired.
const placement = {
  geometry: ['C09', 'C10', 'C26'],
  palette: ['C04', 'C05', 'C06', 'C34', 'C29'],
  words: ['C33', 'C25', 'C35'],
  living: ['C36', 'C37', 'C38', 'C39', 'C40', 'C41'],
  craft: ['C42', 'C43', 'C44'],
  layout: ['P03', 'P04', 'P14'],
  delivery: ['P09', 'P10', 'P13', 'P15'],
  participation: ['A06', 'A07', 'A16', 'A17'],
  anatomy: ['M01', 'M02', 'M17'],
  glance: ['W01', 'W02', 'W15'],
};

const revised = published.pages.map((page) => ({
  ...page,
  sections: page.sections.map((section) => ({
    ...section,
    ...(section.id === 'light' ? { summary: LIGHT_SUMMARY } : {}),
    rules: section.rules.filter((rule) => !(rule.id in retired)).map(reviseRule),
    table: Array.isArray(section.table) ? section.table.map(reviseTable) : reviseTable(section.table),
  })),
}));

const prefixOf = { common: 'C', 'web-page': 'P', 'web-app': 'A', 'mobile-app': 'M', 'watch-app': 'W' };
export const pages = revised.map((page) => {
  const own = new Map([
    ...page.sections.flatMap((section) => section.rules.map((rule) => [rule.id, rule])),
    ...Object.entries(added).filter(([id]) => id[0] === prefixOf[page.slug]),
  ]);
  const sections = page.sections.flatMap((section) => [
    section,
    ...(addedSections[page.slug] ?? [])
      .filter((entry) => entry.after === section.id)
      .map(({ id, title, summary, table = null }) => ({ id, title, summary, rules: [], table })),
  ]);
  const placed = sections.map((section) => ({
    ...section,
    rules: section.id in placement ? placement[section.id].map((id) => own.get(id)) : section.rules,
  }));
  const ids = placed.flatMap((section) => section.rules.map((rule) => rule?.id));
  if (ids.includes(undefined) || ids.length !== own.size || new Set(ids).size !== own.size)
    throw new Error(`2.5.0 places the ${page.slug} rules so that one is missing, unknown or placed twice: ${ids.join(', ')}.`);
  return { ...page, sections: placed };
});

for (const id of Object.keys(added))
  if (before.has(id) || id in retired)
    throw new Error(`2.5.0 adds ${id}, an ID 2.4.0 publishes or this release retires (C22).`);

// The record is 2.4.0's shape. `revisions` is new: every rule this release
// rewrites and whether the change is editorial or normative, so the site can
// badge a reworded rule differently from one whose requirement moved.
export const release = {
  ...published.release,
  version: '2.5.0',
  updated: '2026-12-11',
  implementationStatus:
    'The web product and the mobile product are built on the 2.4.0 rules this release keeps, and adopt its two motifs in their own releases. Conformance is recorded rule by rule in a release record; examples use illustrative data.',
  revisions,
  retired,
  notes: [
    'Re-tunes Daylight (C34). The page is a near-white warm paper, reading and header surfaces are white, and raised takes the page’s own hue; 2.4.0 put a lilac header on a peach page. Text and accents are a step deeper, so the weakest accent pair rises from 4.55:1 to 5.66:1, and the action fill is deep enough for a white label, which rises from a dark one’s 4.64:1 to 5.10:1. No role is added or removed.',
    daylightMigration,
    labelMigration,
    'Daylight runs the nebula (C27), at half its stop alpha, so the hero’s focal object and the specimens sit in a dawn haze rather than on a flat page; every text and accent role clears 5:1 over its core. A gradient may now publish a strength per profile beside its profiles.',
    'Adds a Words & pictures section to the common foundations. C33 puts literal task language at the center: a control is a verb naming its result, a value carries its unit, and no error or permission prompt uses metaphor. C35 makes a chart readable without colour: position before hue, direct labels, one hue for ordered values and a table equivalent. C25 moves into it.',
    'Adds A16, Undo before confirm: a reversible action completes at once and offers Undo for at least six seconds, and confirmation is kept for what cannot be undone. P10 cites C27 for the hero’s ambient motion instead of restating it, and C32 states its duties one at a time; both are editorial.',
    'Retires three rules into the rules that already held them, and publishes each as a tombstone at its old address: C28 into C31, P12 into P05 and M16 into M13. C22 now says a retired ID keeps its address and is never issued again.',
    'C31 makes two of C28’s clauses true of every motif: no motif blocks input, and going back mid-transition settles at once without trapping focus.',
    'Adds the contactPress motif: a press sinks its control in the frame it lands and the release returns over the feedback duration. The primary, secondary and destructive actions name it in place of targetAcquired, which stays with the target marker and the watch action capsule.',
    'Adds the profileShift motif: a profile a control chose reveals in a circle that grows from that control over the context duration, on a view-transition snapshot as C18 now allows; a system scheme change cross-resolves from the root in opacity over the state duration. Reduced cross-resolves within the feedback duration and Static applies at once.',
    'Adds the select and the multi-select (C13). The select reads one choice from a list, with the choice’s own star. The multi-select holds several choices from a long list, on a native select, with a sigil that draws each selection as its own constellation and turns to open the list.',
    'Makes profileShift the default for every surface with a profile control (C06), so a theme change looks the same across products. C06 also leaves the action label to the on-action role, which is now white in Daylight.',
    'Publishes the delivery budgets as numbers in metrics.delivery. P09 and A11 render their budget sentence from them, and its wording is unchanged.',
    'P13 maps a scroll-driven motif onto distance: on a view() timeline it settles by 40% of the element’s entry range, and on a scroll() timeline it spans the whole range.',
    'C02 asks a brief to name the specification version it targets, so its text no longer changes with every release.',
    'A release declares each rule it rewrites as editorial or normative in its revisions record, and the site badges an editorial change Reworded rather than Revised.',
    'Adds the living layer: a common section and its own document, living.json. Seven springs carry physical motion (C36). Four materials (solid, frost, glass and veil), each with a measured tint floor and a backdrop tone clamp, and five depth planes carry translucency and depth (C37). A haptic and an earcon vocabulary carries touch and sound, with sound off until chosen (C38). Six form factors run from the wrist to the wall (C39), each with an aliveness budget of ambient motion, blur, particles and depth (C40).',
    'Adds C41, Any brand, one grammar: themeFromSeed derives the dark, light, astronomy red and ambient profiles from one brand colour, solving each role’s lightness against every surface of its profile, so a product that is not SIMT adopts the system without hand-tuning a role.',
    'Revises the rules that held the visuals back. C10 replaces one 12px blur and an 88% header with the materials and the form factor’s blur budget. C17 admits springs that settle within twice the duration they stand in for. C18 admits clip-path (circle, inset) and filter (brightness, saturate) on an isolated layer or a view-transition snapshot. C27 adds the aurora and glint light jobs and spends ambient motion from the budget. C31 lets a motif name its spring, haptic and earcon.',
    'Adds P14 Pointer physics, A17 Direct manipulation, M17 Live capsule & device depth and W15 Wrist moments, each spending the living layer on its part.',
    'Adds nine motifs, each with a spring where it moves and a Reduced tier in opacity: glintSweep, numberRoll, magneticPull, dragLift, successBloom, parallaxDrift, auroraFlow (an ambient motif), liveRipple and capsuleMorph. Seven components carry them: the glass panel, readout ticker, command dock, reorderable row, completion mark, live badge and live capsule.',
    'Adds component craft, a common section after the component contracts. C42 builds every interactive surface as its essential surface under published layers of light (glow, bevel, sheen, rim, lantern and the focus ring), each moved only by opacity and transform. C43 makes a control answer a hover in depth and light, a press in compression and focus by landing. C44 lets a record, glass surface or feature card carry a lantern that follows a fine pointer. components.json publishes each component’s craft: its layers, what each paints and what each state does to them.',
    'The shared state matrix describes hover, pressed and focus by the layers they move instead of as a tonal change, and it and the component index are generated from this release’s registry: both still listed 2.4.0’s nineteen components.',
    'Adds six motifs: surfaceLift (hover), focusLand (focus), thumbGlide (a selection moving between options), expandReveal (a disclosure opening), lanternFollow (a light following the pointer) and marqueeDrift (the second ambient motif). contactPress now halves the glow beneath a control as it sinks. C18 lets expandReveal alone animate a length: the block size of a disclosure’s own panel.',
    'Adds seven components that carry the craft: the icon action, segmented control, switch, tab strip, disclosure, feature card and signal marquee. The feature card and the marquee open a seventh family, Light and surfaces.',
    'Adds the starlight anchor, a specular white never used as text, a fill or a boundary; the sheen and lantern light jobs (C27), the lantern at half strength in Daylight; and the glow and lift shadows that a light layer carries.',
    'Adds P15, Arrival on scroll: sections arrive once, staggered over at most eight steps, and the settled state is the static state.',
    'Redraws the action gradient as a dawn on the horizon: a horizontal rose-and-ember band with a gold sun rising under the label and a radial bloom along its upper edge. Its Deep Space label is a deep ember-brown in the fill’s own hue instead of Void, clearing 7:1 on every stop of every layer. Daylight carries a white label on a deeper flat ember, without the sheen. A gradient may now carry overlays, published beside its geometry in the token document.',
    'Adds the originBloom motif: a hero’s focal object comes into being once as its page arrives, core first, then its rings and disc, then each node landing along its own orbit with one flare. C27 admits that entrance beside the ambient budget, which it does not spend. Reduced and Static paint the art complete and at rest.',
    'C25 names SIMT Icons as the one icon family on every platform, in place of Lucide or the native library: drawn for SIMT, a 1.25 unit line on a 24 unit grid, 1.65 below 20px/dp, comes round without closing and turns inward to become a part of the icon, and points have sides that curve inward. A selected icon closes its line and tints it in the action role, and the status dot means only unread, live or online.',
    'C07 and the font tokens name the two SIMT typefaces in place of Space Grotesk, Source Sans 3 and El Messiri, a normative change. font.display is Simt Display, for type from about 24px up, and font.body is Simt Text, for text below that. Both carry their own Arabic; font.arabic stays and is Simt Text. The design site’s CDN serves them at https://design.simt.app/font/simt-display/font.css and https://design.simt.app/font/simt-text/font.css, from the deployment that first publishes this note. A product keeps the fonts it has until it adopts these.',
    'Adds the aperture switch to C13: a 52 by 32 track and a thumb that is a six-blade shutter, closed off and open on, with the action colour filling the track, so shape and side tell the state. Adds its motif, apertureOpen, which replaces thumbGlide on the switch and pairs no haptic, the aperture spring it opens on, and the fill layer in the component craft.',
  ],
  history: [
    ...published.release.history,
    { version: published.release.version, updated: published.release.updated, notes: published.release.notes },
  ],
};
