import * as published from '../2.4.0/specification.js';
import { EASING_PURPOSES, motionMotifs } from './motion.js';
import { metrics } from './tokens.js';

// SIMT Design 2.5.0: the 2.4.0 specification, read from the frozen edition, and
// the changes this release makes to it, written as changes.
//
// A release used to be a full copy of the one before, which made a new edition
// a 1,300-line file in which the four rules that moved could not be told from
// the three hundred that did not. Here the published edition is the base and
// this module is the delta: the rules it rewrites, the table it extends and the
// release record. Everything not named below is 2.4.0's, byte for byte, because
// it is 2.4.0's object.
export { releasePath, sources, provenance, faqs, STATE_TREATMENTS } from '../2.4.0/specification.js';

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

// Every rule this release rewrites, keyed by ID. `kind` is the release record's
// answer to the question a reviewer asks of a revised rule (S04): did the
// requirement move, or only its words?
const edits = {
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
const reviseTable = (table) => (table?.caption === MOTIF_TABLE ? motifTable(table) : table);
const reviseRule = (rule) => {
  if (!(rule.id in edits)) return rule;
  const fields = { ...edits[rule.id] };
  delete fields.kind;
  return { ...rule, ...fields };
};

export const pages = published.pages.map((page) => ({
  ...page,
  sections: page.sections.map((section) => ({
    ...section,
    rules: section.rules.map(reviseRule),
    table: Array.isArray(section.table) ? section.table.map(reviseTable) : reviseTable(section.table),
  })),
}));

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
  notes: [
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
