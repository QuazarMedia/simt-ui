import { esc } from './html.js';
import { changeLabel, changeTally } from './rule-changes.js';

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

// A swatch is an empty decorative element, so it needs no text alternative; the
// cell already names the value. 72 swatches on /common made the longer span
// spelling about 2 KB of that page's HTML budget, and a class on each was
// another 1.3 KB: a swatch is the only element a cell can open with, so the
// stylesheet finds it by position and only a gradient carries a class.
export function renderTable(t) {
  const swatch = (c) =>
    /^#[0-9A-F]{6}$/i.test(c)
      ? `<i style="--swatch:${c}"></i>`
      : /^gradient\.[a-z]+$/.test(c)
        ? `<i class="gradient-swatch" style="--swatch:var(--gradient-${c.slice(9)})"></i>`
        : '';
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(t.caption)}"><table><caption>${esc(t.caption)}</caption><thead><tr>${t.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((row) => `<tr>${row.map((c, i) => `<${i ? 'td' : 'th scope="row"'}>${swatch(c)}${esc(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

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

export function renderSection(s, index, history = { changes: new Map(), diffs: new Map(), since: null }) {
  const rule = (r) => {
    const { badge, detail } = renderChange(r, history);
    const change = history.changes.get(r.id);
    return `<li class="rule" id="${r.id.toLowerCase()}" data-level="${r.level}"${change ? ` data-change="${change}"` : ''}><div class="rule-marker"><a href="#${r.id.toLowerCase()}" aria-label="Link to rule ${r.id}">${r.id}</a><span class="level-${r.level}">${r.level.toUpperCase()}</span>${badge}</div><div class="rule-body"><h3>${esc(r.title)}</h3><p>${esc(r.requirement)}</p><div class="acceptance"><span>Acceptance</span><p>${esc(r.acceptance)}</p></div>${detail}</div></li>`;
  };
  return `<section class="spec-section" id="${s.id}" aria-labelledby="${s.id}-title"><header class="section-heading"><span class="section-number">${String(index + 1).padStart(2, '0')}</span><div><h2 id="${s.id}-title">${esc(s.title)}</h2><p>${esc(s.summary)}</p></div></header><ol class="rule-list">${s.rules.map(rule).join('')}</ol>${tablesOf(s).map(renderTable).join('')}</section>`;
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
  const said = changeTally(rules, history.changes);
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
