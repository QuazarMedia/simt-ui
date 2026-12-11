import * as published from '../2.4.0/specification.js';
import { EASING_PURPOSES, motionMotifs } from './motion.js';
import { gradients, metrics, themeProfiles } from './tokens.js';
import { themeProfiles as publishedProfiles } from '../2.4.0/tokens.js';

// SIMT Design 2.5.0: the 2.4.0 specification, read from the frozen edition, and
// the changes this release makes to it, written as changes.
//
// A release used to be a full copy of the one before, which made a new edition
// a 1,300-line file in which the four rules that moved could not be told from
// the three hundred that did not. Here the published edition is the base and
// this module is the delta: the rules it rewrites, the table it extends and the
// release record. Everything not named below is 2.4.0's, byte for byte, because
// it is 2.4.0's object.
export { releasePath, sources, provenance, STATE_TREATMENTS } from '../2.4.0/specification.js';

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

// Rules this release retires (R01). A retired rule leaves the rule set, keeps its
// address as a tombstone after the rule that now holds its requirement, and its
// ID is never issued again (C22). The record is cumulative: a later release
// carries these entries forward, so a tombstone outlives the release that made it.
// Each successor is in the same part, so the tombstone and its successor share
// a page.
export const retired = {
  C28: {
    title: before.get('C28').title,
    into: 'C31',
    retiredIn: '2.5.0',
    reason:
      'It specified one motif, apertureMorph, as a rule. motion.json publishes that motif with its properties, duration and tiers, and C31 now carries its two general clauses for every motif.',
  },
  P12: {
    title: before.get('P12').title,
    into: 'P05',
    retiredIn: '2.5.0',
    reason: 'It restated P05 for live specimens. P05 now covers the atlas and every live figure on a public page.',
  },
  M16: {
    title: before.get('M16').title,
    into: 'M13',
    retiredIn: '2.5.0',
    reason:
      'It was the third statement on mobile of caching static drawing and allocating nothing per frame. M13 now holds it once, with the shader fallback.',
  },
};

// Every rule this release rewrites, keyed by ID. `kind` is the release record's
// answer to the question a reviewer asks of a revised rule (S04): did the
// requirement move, or only its words?
const edits = {
  // Daylight kept only lines, so the hero's focal object and every specimen sat
  // on a flat page. It now runs the nebula at half strength (L02).
  C27: {
    kind: 'normative',
    requirement: before
      .get('C27')
      .requirement.replace(
        'Deep Space uses the whole grammar, Daylight keeps horizon and spectrum, and astronomy red and watch ambient use none.',
        'Deep Space uses the whole grammar. Daylight keeps horizon, spectrum and the nebula at half its stop alpha, so on a light page it reads as a dawn haze; astronomy red and watch ambient use none.',
      ),
    acceptance: `${before.get('C27').acceptance} In Daylight every text and accent role clears 4.5:1 on each nebula stop composited over the background.`,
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
  // C28's two general clauses bind every motif, not only apertureMorph.
  C31: {
    kind: 'normative',
    requirement: C31.requirement.replace(
      'A change with no motif does not animate.',
      'A change with no motif does not animate. No motif blocks input: a person can act or go back mid-transition, and the change settles at once without trapping focus.',
    ),
    acceptance: C31.acceptance.replace(
      'A port reproduces',
      'A navigation morphs at most one focal anchor (apertureMorph). A port reproduces',
    ),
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
const successor = (id) => retired[id]?.into ?? id;
export const currentRuleId = successor;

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
const componentTable = (table) => ({
  ...table,
  rows: table.rows.map(([name, ids]) => [name, [...new Set(ids.split(', ').map(successor))].join(', ')]),
});
// The gradient registry and the atmosphere table were generated from 2.4.0's
// gradients; their Profiles column and Daylight row follow this release's (L02).
const strengthLabel = (g) => g.profiles.map((name) => (g.strength?.[name] ? `${name} (half strength)` : name)).join(', ');
const gradientTable = (table) => ({
  ...table,
  rows: table.rows.map((row) => {
    const g = gradients.find((candidate) => `gradient.${candidate.name}` === row[0]);
    return [...row.slice(0, -1), strengthLabel(g)];
  }),
});
const atmosphereTable = (table) => ({
  ...table,
  rows: table.rows.map((row) => (row[0] === 'Daylight' ? ['Daylight', 'Flat background; one half-strength nebula behind the focal object', ...row.slice(2)] : row)),
});
const reviseTable = (table) =>
  ({ [MOTIF_TABLE]: motifTable, [COMPONENT_TABLE]: componentTable, 'Gradient registry': gradientTable, 'Atmosphere by surface': atmosphereTable })[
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
for (const name of Object.keys(themeProfiles))
  if (name !== 'daylight' && JSON.stringify(themeProfiles[name]) !== JSON.stringify(publishedProfiles[name]))
    throw new Error(`2.5.0 changes the ${name} profile, which review 0002 leaves as 2.4.0 published it.`);
const daylightMigration = `Daylight migration (C24): ${changedDaylight
  .map(([role, value]) => `${role} ${publishedProfiles.daylight[role]} → ${value}`)
  .join(', ')}. A product that reads roles needs no change; one that pinned a Daylight value replaces it with the value on the right.`;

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
};

// Sections this release adds, each after the section it names (R02).
const addedSections = {
  common: [
    {
      after: 'typography',
      id: 'words',
      title: 'Words & pictures',
      summary: 'Literal words at the center; real images and honest charts around them.',
    },
  ],
};

// Every section whose rules this release adds to, moves or reorders, with the
// rule IDs it holds in order. A section not named keeps 2.4.0's rules, less any
// it retired. C25 moves without a word changed, so it is not a revision.
const placement = {
  geometry: ['C09', 'C10', 'C26'],
  palette: ['C04', 'C05', 'C06', 'C34', 'C29'],
  words: ['C33', 'C25', 'C35'],
  participation: ['A06', 'A07', 'A16'],
};

const revised = published.pages.map((page) => ({
  ...page,
  sections: page.sections.map((section) => ({
    ...section,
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
      .map(({ id, title, summary }) => ({ id, title, summary, rules: [], table: null })),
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
    'Re-tunes Daylight (C34). The page is a near-white warm paper, reading and header surfaces are white, and raised takes the page’s own hue; 2.4.0 put a lilac header on a peach page. Text and accents are a step deeper, so the weakest accent pair rises from 4.55:1 to 5.66:1, and the action fill is a step lighter, so its dark label rises from 4.64:1 to 5.10:1. No role is added or removed.',
    daylightMigration,
    'Daylight runs the nebula (C27), at half its stop alpha, so the hero’s focal object and the specimens sit in a dawn haze rather than on a flat page; every text and accent role clears 5:1 over its core. A gradient may now publish a strength per profile beside its profiles.',
    'Adds a Words & pictures section to the common foundations. C33 puts literal task language at the center: a control is a verb naming its result, a value carries its unit, and no error or permission prompt uses metaphor. C35 makes a chart readable without colour: position before hue, direct labels, one hue for ordered values and a table equivalent. C25 moves into it unchanged.',
    'Adds A16, Undo before confirm: a reversible action completes at once and offers Undo for at least six seconds, and confirmation is kept for what cannot be undone. P10 cites C27 for the hero’s ambient motion instead of restating it, and C32 states its duties one at a time; both are editorial.',
    'Retires three rules into the rules that already held them, and publishes each as a tombstone at its old address: C28 into C31, P12 into P05 and M16 into M13. C22 now says a retired ID keeps its address and is never issued again.',
    'C31 makes two of C28’s clauses true of every motif: no motif blocks input, and going back mid-transition settles at once without trapping focus.',
    'Adds the contactPress motif: a press sinks its control in the frame it lands and the release returns over the feedback duration. The primary, secondary and destructive actions name it in place of targetAcquired, which stays with the target marker and the watch action capsule.',
    'Adds the profileShift motif: a theme profile change cross-resolves from the root in opacity, over the state duration in Full and within the feedback duration in Reduced, and applies at once in Static. A clipped circular reveal is not offered, because C18 rules out clip-path.',
    'Publishes the delivery budgets as numbers in metrics.delivery. P09 and A11 render their budget sentence from them, and its wording is unchanged.',
    'P13 maps a scroll-driven motif onto distance: on a view() timeline it settles by 40% of the element’s entry range, and on a scroll() timeline it spans the whole range.',
    'C02 asks a brief to name the specification version it targets, so its text no longer changes with every release.',
    'A release declares each rule it rewrites as editorial or normative in its revisions record, and the site badges an editorial change Reworded rather than Revised.',
  ],
  history: [
    ...published.release.history,
    { version: published.release.version, updated: published.release.updated, notes: published.release.notes },
  ],
};
