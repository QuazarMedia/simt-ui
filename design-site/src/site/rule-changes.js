// Which rules a release added or revised, measured against the release before
// it. Rule IDs are stable public contracts (C22), so the comparison is by ID.
// A difference that is only the release's own version number is not a change:
// C02 asks each brief to name "version X", and counting that sentence would
// mark the rule revised in every release whether or not anything moved.

const FIELDS = ['title', 'level', 'requirement', 'acceptance'];

// The kinds a change can be, in the order a summary names them. A revision is
// `reworded` when the release record declares it editorial (S04): the words
// moved and the requirement did not. The label is the kind capitalised, so a
// badge, a summary and the palette cannot spell one kind two ways.
export const CHANGE_KINDS = ['new', 'revised', 'reworded', 'retired'];
export const changeLabel = (kind) => kind.charAt(0).toUpperCase() + kind.slice(1);

/** "2 new, 1 reworded" for the rules given, or '' when none of them changed.
 * Pass a part's tombstones with its rules, so a retirement is counted too. */
export function changeTally(rules, changes) {
  return CHANGE_KINDS.map((kind) => [kind, rules.filter((rule) => changes.get(rule.id) === kind).length])
    .filter(([, count]) => count)
    .map(([kind, count]) => `${count} ${kind}`)
    .join(', ');
}
const semver = (version) => version.split('.').map(Number);
const older = (a, b) => {
  const [x, y] = [semver(a), semver(b)];
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] < y[i];
  return false;
};

// A release's retired rules, keyed by the rule each went into, so a page can set
// each tombstone after its successor (R01). The record is cumulative, so a
// tombstone outlives the release that retired it.
export function tombstonesOf(release) {
  const into = new Map();
  for (const [id, entry] of Object.entries(release.retired ?? {})) into.set(entry.into, [...(into.get(entry.into) ?? []), { id, ...entry }]);
  return into;
}

/** The tombstones that follow the rules given, in rule order. */
export const tombstonesAfter = (rules, tombstones) => rules.flatMap((rule) => tombstones?.get(rule.id) ?? []);

export function rulesById(spec) {
  return new Map(spec.pages.flatMap((page) => page.sections.flatMap((section) => section.rules.map((rule) => [rule.id, rule]))));
}

export function previousRelease(product, all) {
  return all
    .filter((candidate) => older(candidate.version, product.version))
    .sort((a, b) => (older(a.version, b.version) ? 1 : -1))[0] ?? null;
}

export function ruleChanges(current, previous) {
  if (!previous) return { since: null, changes: new Map(), diffs: new Map() };
  const before = rulesById(previous.spec);
  // A release that keeps a revisions record declares every rule it rewrites
  // and the kind of each. One that does not (2.4.0 and earlier) reads as
  // revised throughout, which is what it said at the time.
  const declared = current.spec.release.revisions;
  const neutral = (text, version) => String(text).replaceAll(version, '{version}');
  const changes = new Map();
  const diffs = new Map();
  for (const [id, rule] of rulesById(current.spec)) {
    const old = before.get(id);
    if (!old) {
      changes.set(id, 'new');
      continue;
    }
    const moved = FIELDS.filter((field) => neutral(rule[field], current.version) !== neutral(old[field], previous.version));
    if (!moved.length) continue;
    changes.set(id, declared?.[id] === 'editorial' ? 'reworded' : 'revised');
    diffs.set(
      id,
      moved.map((field) => ({ field, ops: wordDiff(neutral(old[field], previous.version), neutral(rule[field], current.version)) })),
    );
  }
  // A release that keeps a revisions record also accounts for every rule it
  // drops: each is retired in this release, into a rule it keeps (C22).
  if (declared) {
    const after = rulesById(current.spec);
    const retired = current.spec.release.retired ?? {};
    for (const id of before.keys()) {
      if (after.has(id)) continue;
      if (retired[id]?.retiredIn !== current.version)
        throw new Error(
          `${current.version} drops ${id}, which ${previous.version} publishes, without retiring it. Retire it into the rule that now holds its requirement, in release.retired.`,
        );
      changes.set(id, 'retired');
    }
    for (const [id, entry] of Object.entries(retired))
      if (entry.retiredIn === current.version && (!before.has(id) || after.has(id)))
        throw new Error(`${current.version} retires ${id}, but ${previous.version} does not publish it or ${current.version} still does.`);
    const found = [...diffs.keys()].sort().join(', ');
    const named = Object.keys(declared).sort().join(', ');
    if (found !== named)
      throw new Error(
        `${current.version} declares revisions to ${named || 'no rule'}, but its text differs from ${previous.version} in ${found || 'no rule'}. Declare each rewrite as editorial or normative in release.revisions.`,
      );
  }
  return { since: previous.version, changes, diffs };
}

// A word-level diff, trimmed to the changed words and a few words of context on
// each side. Rule prose is a few hundred words at most, so the quadratic LCS
// table stays small.
export function wordDiff(before, after, context = 4) {
  const a = before.split(/(\s+)/).filter(Boolean);
  const b = after.split(/(\s+)/).filter(Boolean);
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1)
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const ops = [];
  const push = (type, text) => {
    const last = ops.at(-1);
    if (last?.type === type) last.text += text;
    else ops.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      push('same', a[i]);
      i += 1;
      j += 1;
    } else if (j < b.length && (i === a.length || table[i][j + 1] > table[i + 1][j])) push('add', b[j++]);
    else push('remove', a[i++]);
  }
  const words = (text) => text.split(/(\s+)/).filter(Boolean);
  return ops.map((op, index) => {
    if (op.type !== 'same') return op;
    const parts = words(op.text);
    const keep = context * 2;
    const head = index === 0 ? [] : parts.slice(0, keep);
    const tail = index === ops.length - 1 ? [] : parts.slice(-keep);
    if (head.length + tail.length >= parts.length) return op;
    return { type: 'same', text: `${head.join('')}${head.length ? ' … ' : '… '}${tail.join('')}`.replace(/\s+…\s+$/, ' …') };
  });
}
