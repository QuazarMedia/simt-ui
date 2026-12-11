import { esc } from './html.js';
import { changeLabel, changeTally, tombstonesAfter } from './rule-changes.js';

// Pure renderers shared by the page generator. Nothing here reads the product
// or the filesystem; every input arrives as an argument.

// Pretty JSON, except that a flat array or object of primitives stays on one
// line when it fits: one color component or one pair reference per indented
// line was about a fifth of every machine export an agent has to read.
export const json = (value) =>
  JSON.stringify(value, null, 2).replace(/([[{])\n\s+([^[\]{}]*?)\n\s*([\]}])/g, (match, open, inner, close) => {
    const line = `${open}${open === '{' ? ' ' : ''}${inner.replace(/,\n\s+/g, ', ')}${open === '{' ? ' ' : ''}${close}`;
    return line.length <= 160 ? line : match;
  }) + '\n';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

export const tablesOf = (s) =>
  s.table === undefined || s.table === null ? [] : Array.isArray(s.table) ? s.table : [s.table];
export function tableFields(s) {
  const tables = tablesOf(s);
  if (tables.length === 1) return { table: tables[0] };
  if (tables.length === 0) return {};
  return { tables };
}

// A swatch is drawn by the cell that names the value: the cell carries the colour
// in --swatch and the stylesheet paints it before the text. An element per swatch
// cost 7 bytes each, 64 times on /common, for a box with nothing in it; a cell
// without a colour carries no style and draws nothing. A gradient is a band
// rather than a chip, so its cell also carries a class.
const SWATCH = /^(#[0-9A-F]{6}|rgb\([\d .\/]+\))$/i;
export function renderTable(t) {
  const swatch = (c) =>
    SWATCH.test(c)
      ? ` style="--swatch:${c}"`
      : /^gradient\.[a-z]+$/.test(c)
        ? ` class="gradient" style="--swatch:var(--gradient-${c.slice(9)})"`
        : '';
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(t.caption)}"><table><caption>${esc(t.caption)}</caption><thead><tr>${t.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((row) => `<tr>${row.map((c, i) => `<${i ? 'td' : 'th scope="row"'}${swatch(c)}>${esc(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// Rule prose is plain text with two marks. A rule ID links to the rule it names
// (E02): `cite` returns its address, or null when no rule or tombstone holds
// that ID, so a code like P95 stays text. A backticked span is code, and an ID
// inside one is never a link. The text is escaped before either is read.
const RULE_ID = /\b[CPAMW]\d\d\b/g;
export const prose = (text, cite = () => null) =>
  esc(text)
    .split(/`([^`]+)`/)
    .map((part, i) =>
      i % 2
        ? `<code>${part}</code>`
        : part.replace(RULE_ID, (id) => {
            const href = cite(id);
            return href === null ? id : `<a href="${href}">${id}</a>`;
          }),
    )
    .join('');

const FIELD_LABELS = { title: 'Title', level: 'Level', requirement: 'Requirement', acceptance: 'Acceptance' };

// The change a release made to a rule, against the release before it: a badge,
// and for a revision the changed words themselves, so a reader comparing
// versions does not have to open both.
function renderChange(rule, { changes, diffs, since }) {
  const change = changes.get(rule.id);
  if (!change) return { badge: '', detail: '' };
  const badge = `<span class="rule-change" data-change="${change}">${changeLabel(change)}<span class="visually-hidden"> since ${since}</span></span>`;
  const fields = diffs.get(rule.id);
  if (!fields) return { badge, detail: '' };
  const ops = (field) =>
    field.ops
      .map(({ type, text }) => (type === 'add' ? `<ins>${esc(text)}</ins>` : type === 'remove' ? `<del>${esc(text)}</del>` : esc(text)))
      .join('');
  const detail = `<details class="rule-diff"><summary>What changed since ${since}</summary>${fields.map((field) => `<p><span>${FIELD_LABELS[field.field]}</span>${ops(field)}</p>`).join('')}</details>`;
  return { badge, detail };
}

// A retired rule's address, kept after the rule that now holds its requirement
// (C22, R01). It carries no level: it is not a rule a reader has to meet.
const tombstone = (t, changes, cite) =>
  `<li class="tombstone" id="${t.id.toLowerCase()}"${changes.get(t.id) ? ' data-change="retired"' : ''}><div class="rule-marker"><a href="#${t.id.toLowerCase()}" aria-label="Rule ${t.id}">${t.id}</a><b>RETIRED</b></div><div class="rule-body"><h3>${esc(t.title)}</h3><p>Retired in ${t.retiredIn} into <a href="#${t.into.toLowerCase()}">${t.into}</a>. ${prose(t.reason, cite)}</p></div></li>`;

// What a section asks of a reader, said under its heading (E03): "3 rules: 2
// must, 1 should", or "all must" when every rule shares a level.
export function sectionCount(rules) {
  if (!rules.length) return '';
  const levels = ['must', 'should', 'may'].map((level) => [level, rules.filter((r) => r.level === level).length]).filter(([, n]) => n);
  const said = levels.length === 1 ? `all ${levels[0][0]}` : levels.map(([level, n]) => `${n} ${level}`).join(', ');
  return `${rules.length} ${rules.length === 1 ? 'rule' : 'rules'}: ${rules.length === 1 ? levels[0][0] : said}`;
}

export function renderSection(s, index, history = { changes: new Map(), diffs: new Map(), since: null }, cite = () => null) {
  const rule = (r) => {
    const { badge, detail } = renderChange(r, history);
    const change = history.changes.get(r.id);
    return `<li class="rule" id="${r.id.toLowerCase()}" data-level="${r.level}"${change ? ` data-change="${change}"` : ''}><div class="rule-marker"><a href="#${r.id.toLowerCase()}" aria-label="Rule ${r.id}">${r.id}</a><b>${r.level.toUpperCase()}</b>${badge}</div><div class="rule-body"><h3>${esc(r.title)}</h3><p>${prose(r.requirement, cite)}</p><div class="acceptance"><span>Acceptance</span><p>${prose(r.acceptance, cite)}</p></div>${detail}</div></li>${tombstonesAfter([r], history.tombstones).map((t) => tombstone(t, history.changes, cite)).join('')}`;
  };
  return `<section class="spec-section" id="${s.id}" aria-labelledby="${s.id}-title"><header class="section-heading"><span class="section-number">${String(index + 1).padStart(2, '0')}</span><div><h2 id="${s.id}-title">${esc(s.title)}</h2><p>${esc(s.summary)}</p>${s.rules.length ? `<p class="section-count">${sectionCount(s.rules)}</p>` : ''}</div></header><ol class="rule-list">${s.rules.map(rule).join('')}</ol>${tablesOf(s).map(renderTable).join('')}</section>`;
}

// The figure that opens the common foundations. It used to repeat the
// overview's grammar specimen; it now says what this part holds and what this
// release changed, from the rules themselves. Each section is a stop on the
// part's context spine and a link to it, so the figure is navigation rather
// than ornament (C01, C03).
export function renderPartSummary(p, history, changedHref) {
  const rules = p.sections.flatMap((s) => s.rules);
  const levels = ['must', 'should', 'may']
    .map((level) => [level, rules.filter((r) => r.level === level).length])
    .filter(([, count]) => count);
  const said = changeTally([...rules, ...tombstonesAfter(rules, history.tombstones)], history.changes);
  const change = history.since
    ? said
      ? `<a class="summary-change" href="${changedHref}">${said} since ${history.since}</a>`
      : `<span class="summary-change">Unchanged since ${history.since}</span>`
    : '';
  const stops = p.sections
    .map((s, i) => [s, i])
    .filter(([s]) => s.rules.length)
    .map(
      ([s, i]) =>
        `<li><a href="#${s.id}"><i></i><small>${String(i + 1).padStart(2, '0')}</small>${esc(s.title)}<small>${s.rules.length} ${s.rules.length === 1 ? 'rule' : 'rules'}</small></a></li>`,
    )
    .join('');
  const share = levels.map(([level, count]) => `${count} ${level.toUpperCase()}`).join(', ');
  return `<figure class="specimen specimen-summary"><div class="part-summary"><p class="eyebrow">THIS PART AT A GLANCE</p><p class="summary-count"><strong>${rules.length}</strong> rules</p><div class="level-bar" role="img" aria-label="${share}">${levels
    .map(([level, count]) => `<span class="level-${level}" style="flex-grow:${count}"></span>`)
    .join('')}</div><p class="level-legend">${levels
    .map(([level, count]) => `<span class="level-${level}">${level.toUpperCase()} <b>${count}</b></span>`)
    .join('')}</p>${change}<ol class="summary-spine" aria-label="Sections with rules">${stops}</ol></div><figcaption>Generated from this release's rules · every stop is a link</figcaption></figure>`;
}
