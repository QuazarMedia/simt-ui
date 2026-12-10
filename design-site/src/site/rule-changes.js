// Which rules a release added or revised, measured against the release before
// it. Rule IDs are stable public contracts (C22), so the comparison is by ID.
// A difference that is only the release's own version number is not a change:
// C02 asks each brief to name "version X", and counting that sentence would
// mark the rule revised in every release whether or not anything moved.

const FIELDS = ['title', 'level', 'requirement', 'acceptance'];
const semver = (version) => version.split('.').map(Number);
const older = (a, b) => {
  const [x, y] = [semver(a), semver(b)];
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] < y[i];
  return false;
};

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
    changes.set(id, 'revised');
    diffs.set(
      id,
      moved.map((field) => ({ field, ops: wordDiff(neutral(old[field], previous.version), neutral(rule[field], current.version)) })),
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
