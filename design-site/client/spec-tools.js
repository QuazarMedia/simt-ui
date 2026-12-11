import { normalizeRuleId, reveal, wordStart } from './find.js';
import { peek } from './rule-peek.js';
import { acquire, copyText, notify } from './shared.js';

// Rule filter, change filter, match highlighting, rule navigation and the
// scroll-spy on a specification part. Everything here enhances static HTML that
// already reads completely without it.
const LEVELS = ['all', 'must', 'should', 'may'];

export function init() {
  const content = document.querySelector('.spec-content');
  peek(content);
  const rules = [...content.querySelectorAll('.rule[data-level]')].map((element) => ({
    element,
    id: element.id.toUpperCase(),
    level: element.dataset.level,
    change: element.dataset.change ?? '',
    text: element.textContent.toLowerCase(),
  }));
  if (!rules.length) return;
  // A tombstone keeps a retired rule's address (C22). It is not a rule to count,
  // step or copy, so it shows with no filter, or when its ID, its words or the
  // changed view asks for it.
  const tombstones = [...content.querySelectorAll('.tombstone')].map((element) => ({
    element,
    id: element.id.toUpperCase(),
    change: element.dataset.change ?? '',
    text: element.textContent.toLowerCase(),
  }));
  const sections = [...content.querySelectorAll('.spec-section')];
  const extras = [...content.children].filter((node) => node.matches('section') && !node.querySelector('.rule'));
  const changedCount = rules.filter((rule) => rule.change).length;
  const since = content.dataset.since ?? '';

  const bar = document.createElement('div');
  bar.className = 'spec-toolbar';
  bar.setAttribute('role', 'search');
  bar.innerHTML = `<div class="spec-search-field"><input type="search" class="spec-search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Filter rules: an ID like C5, or words like contrast motion" aria-label="Filter normative rules" aria-describedby="spec-filter-count"><button type="button" class="spec-search-clear" aria-label="Clear the filter" hidden><span aria-hidden="true">×</span></button></div><div class="pill-row" role="group" aria-label="Filter by normative level">${LEVELS.map((level) => `<button type="button" class="pill pill-sm" data-filter-level="${level}" aria-pressed="${level === 'all'}">${level.toUpperCase()}</button>`).join('')}${changedCount ? `<button type="button" class="pill pill-sm pill-change" data-filter-changed aria-pressed="false">Changed since ${since} <b>${changedCount}</b></button>` : ''}</div><p class="spec-filter-count" id="spec-filter-count" aria-live="polite"></p><button type="button" class="pill pill-sm" data-copy-checklist>Copy checklist</button>`;
  content.prepend(bar);
  const empty = document.createElement('div');
  empty.className = 'spec-empty';
  empty.hidden = true;
  empty.innerHTML = '<p><strong>No rule matches this filter.</strong> <span data-empty-hint></span></p><div class="spec-empty-actions"><button type="button" class="button button-secondary" data-filter-reset>Show every rule</button><button type="button" class="button button-secondary" data-filter-everywhere hidden></button></div>';
  const emptyHint = empty.querySelector('[data-empty-hint]');
  const everywhere = empty.querySelector('[data-filter-everywhere]');
  const canSearchEverywhere = Boolean(document.querySelector('[data-palette-open]'));
  bar.after(empty);
  // The toolbar scrolls away with the article, so while a filter hides rules
  // the sticky page navigation says so and offers the way back.
  const navStatus = document.createElement('div');
  navStatus.className = 'local-nav-filter';
  navStatus.hidden = true;
  navStatus.innerHTML = '<p></p><button type="button" class="pill pill-sm">Show every rule</button>';
  document.querySelector('.local-nav ol')?.before(navStatus);

  const search = bar.querySelector('.spec-search');
  const clear = bar.querySelector('.spec-search-clear');
  const levelButtons = [...bar.querySelectorAll('[data-filter-level]')];
  const changedButton = bar.querySelector('[data-filter-changed]');
  const count = bar.querySelector('.spec-filter-count');
  const checklist = bar.querySelector('[data-copy-checklist]');
  const navItems = new Map([...document.querySelectorAll('.local-nav ol a')].map((a) => [a.hash.slice(1), a.closest('li')]));
  const state = { query: '', level: 'all', changed: false };
  const highlights = 'highlights' in CSS && typeof Highlight === 'function';

  const terms = (query) => query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (rule, words, patterns) => {
    if (!words.length) return true;
    const id = words.length === 1 ? normalizeRuleId(words[0]) : null;
    if (id) return rule.id === id;
    return patterns.every((pattern) => pattern.test(rule.text));
  };

  // Matches are painted with the CSS Custom Highlight API: no element is
  // inserted into the rule text, so nothing re-flows and nothing is announced.
  const paint = (words) => {
    if (!highlights) return;
    CSS.highlights.delete('spec-match');
    if (!words.length || (words.length === 1 && normalizeRuleId(words[0]))) return;
    const finders = words.map((word) => wordStart(word, 'giu'));
    const ranges = [];
    for (const rule of rules) {
      if (rule.element.hidden) continue;
      const walker = document.createTreeWalker(rule.element.querySelector('.rule-body'), NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node && ranges.length < 400; node = walker.nextNode()) {
        for (const finder of finders) {
          for (const hit of node.data.matchAll(finder)) {
            const range = new Range();
            range.setStart(node, hit.index);
            range.setEnd(node, hit.index + hit[0].length);
            ranges.push(range);
          }
        }
      }
    }
    CSS.highlights.set('spec-match', new Highlight(...ranges));
  };

  const writeUrl = () => {
    const url = new URL(location.href);
    const set = (key, value) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
    set('q', state.query.trim());
    set('level', state.level === 'all' ? '' : state.level);
    set('changed', state.changed ? '1' : '');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  };

  // A change the reader made brings rules back with listReveal; restoring a
  // filter from the address is the page loading, and nothing moves on load.
  const apply = ({ syncUrl = true, arrive = true } = {}) => {
    const words = terms(state.query);
    const patterns = words.map((word) => wordStart(word));
    // The reader is looking at the toolbar or, past it, at the first rule still
    // on screen. Arrivals from there down are the ones in view; this reads the
    // layout before anything changes, so it costs no extra layout pass.
    const from = arrive
      ? bar.getBoundingClientRect().bottom > 0
        ? bar
        : (rules.find((rule) => !rule.element.hidden && rule.element.getBoundingClientRect().bottom > 0)?.element ?? bar)
      : null;
    const arrivals = [];
    let shown = 0;
    for (const rule of rules) {
      const visible =
        (state.level === 'all' || rule.level === state.level) && (!state.changed || rule.change) && matches(rule, words, patterns);
      if (visible && rule.element.hidden) arrivals.push(rule.element);
      rule.element.hidden = !visible;
      if (visible) shown += 1;
    }
    reveal(from ? arrivals.filter((element) => from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) : [], content);
    const filtering = shown !== rules.length;
    let stones = 0;
    for (const stone of tombstones) {
      stone.element.hidden =
        filtering && !(state.level === 'all' && (!state.changed || stone.change) && matches(stone, words, patterns));
      if (!stone.element.hidden) stones += 1;
    }
    for (const section of sections) {
      const own = [...section.querySelectorAll('.rule[data-level], .tombstone')];
      if (!own.length) continue;
      section.hidden = own.every((rule) => rule.hidden);
      navItems.get(section.id)?.toggleAttribute('data-filtered-out', section.hidden);
    }
    // Reference material has no rules to match, so it steps aside while a
    // filter is active rather than standing under a count of zero.
    for (const extra of extras) extra.hidden = filtering;
    for (const [id, item] of navItems) if (extras.some((extra) => extra.id === id)) item.toggleAttribute('data-filtered-out', filtering);
    empty.hidden = shown + stones !== 0;
    if (shown + stones === 0) {
      // A rule ID from another part, or words this part never uses, may still
      // be one keystroke away in the rest of the specification.
      const query = state.query.trim();
      const id = words.length === 1 ? normalizeRuleId(words[0]) : null;
      const narrowed = state.level !== 'all' || state.changed;
      emptyHint.textContent = id
        ? `${id} is not part of this page.`
        : narrowed
          ? 'Try fewer words, or every level and every rule.'
          : 'Try fewer words, or a rule ID such as C05.';
      everywhere.hidden = !canSearchEverywhere || !query;
      everywhere.textContent = id ? `Find ${id} in every part` : `Search every part for “${query}”`;
    }
    count.textContent = filtering ? `${shown} of ${rules.length} rules` : `${rules.length} rules`;
    navStatus.hidden = !filtering;
    navStatus.firstChild.textContent = `Filtered: ${shown} of ${rules.length} rules`;
    clear.hidden = !search.value;
    checklist.disabled = shown === 0;
    for (const button of levelButtons) button.setAttribute('aria-pressed', String(button.dataset.filterLevel === state.level));
    changedButton?.setAttribute('aria-pressed', String(state.changed));
    paint(words);
    if (syncUrl) writeUrl();
  };

  const reset = () => {
    state.query = '';
    state.level = 'all';
    state.changed = false;
    search.value = '';
    apply();
  };

  search.addEventListener('input', () => {
    state.query = search.value;
    apply();
  });
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && search.value) {
      event.preventDefault();
      state.query = '';
      search.value = '';
      apply();
    }
  });
  // C13: a non-empty field offers a 44px Clear that returns focus to the field.
  clear.addEventListener('click', () => {
    state.query = '';
    search.value = '';
    apply();
    search.focus();
  });
  for (const button of levelButtons) {
    button.addEventListener('click', () => {
      state.level = button.dataset.filterLevel;
      apply();
    });
  }
  changedButton?.addEventListener('click', () => {
    state.changed = !state.changed;
    apply();
  });
  empty.querySelector('[data-filter-reset]').addEventListener('click', () => {
    reset();
    search.focus();
  });
  everywhere.addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('simt:search', { detail: { query: state.query.trim() } }));
  });
  // Clearing from the navigation keeps the rule the reader was on where it
  // was, rather than letting every section above it push it down the page.
  navStatus.querySelector('button').addEventListener('click', () => {
    const anchor = rules.find((rule) => !rule.element.hidden && rule.element.getBoundingClientRect().bottom > 0);
    const before = anchor?.element.getBoundingClientRect().top ?? 0;
    reset();
    if (anchor) scrollBy({ top: anchor.element.getBoundingClientRect().top - before, behavior: 'instant' });
    const nav = document.querySelector('.local-nav');
    (nav.querySelector('a[aria-current]') ?? nav.querySelector('ol a'))?.focus({ preventScroll: true });
  });

  // Restore a shared or bookmarked filter (not private, C21).
  const params = new URLSearchParams(location.search);
  state.query = params.get('q') ?? '';
  state.level = LEVELS.includes(params.get('level')) ? params.get('level') : 'all';
  state.changed = params.get('changed') === '1' && Boolean(changedButton);
  search.value = state.query;
  apply({ syncUrl: false, arrive: false });

  // Copied links use the page's canonical address, so a link copied from a
  // preview deployment or a local build still points at the publication.
  const base = document.querySelector('link[rel="canonical"]')?.href ?? `${location.origin}${location.pathname}`;
  const ruleUrl = (rule) => `${base}#${rule.element.id}`;
  const ruleTitle = (rule) => rule.element.querySelector('h3')?.textContent ?? '';

  // The visible rules become a review checklist: the filter a reviewer built is
  // the scope of the review, and each rule's acceptance line is its test.
  checklist.addEventListener('click', () => {
    const visible = rules.filter((rule) => !rule.element.hidden);
    const scope = [
      state.query.trim() && `“${state.query.trim()}”`,
      state.level !== 'all' && `${state.level.toUpperCase()} only`,
      state.changed && `changed since ${since}`,
    ].filter(Boolean);
    const heading = `${document.title}: ${visible.length} of ${rules.length} rules${scope.length ? ` (${scope.join(', ')})` : ''}`;
    const items = visible.map((rule) => {
      const acceptance = rule.element.querySelector('.acceptance p')?.textContent ?? '';
      return `- [ ] [${rule.id} ${ruleTitle(rule)}](${ruleUrl(rule)}) · ${rule.level.toUpperCase()} — ${acceptance}`;
    });
    copyText(`${heading}\n\n${items.join('\n')}\n`, `checklist of ${visible.length} rules`);
  });

  // The rule ID copies its canonical link; Shift copies a Markdown citation.
  const edition = document.querySelector('[data-version-select] option[selected]')?.textContent.replace(' (latest)', '') ?? '';
  for (const rule of rules) {
    const link = rule.element.querySelector('.rule-marker a');
    link?.addEventListener('click', (event) => {
      const url = ruleUrl(rule);
      if (event.shiftKey) {
        event.preventDefault();
        copyText(`[${rule.id} ${ruleTitle(rule)}](${url}) (SIMT Design ${edition})`, `citation for ${rule.id}`);
        return;
      }
      copyText(url, `${rule.id} link · Shift-click copies a citation`);
    });
  }

  // Deep links land on a rule that is acquired once (C03), never in a loop.
  const target = () => {
    const element = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (element?.matches('.rule')) {
      if (element.hidden) reset();
      acquire(element);
    }
  };
  window.addEventListener('hashchange', target);
  target();

  // j and k step through the visible rules outside text fields.
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== 'j' && event.key !== 'k') return;
    if (event.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], dialog')) return;
    const visible = rules.filter((rule) => !rule.element.hidden);
    if (!visible.length) return;
    const line = innerHeight * 0.25;
    const index = visible.findIndex((rule) => rule.element.getBoundingClientRect().top > line + 4);
    const current = index === -1 ? visible.length : index;
    const next = event.key === 'j' ? visible[Math.min(current, visible.length - 1)] : visible[Math.max(current - 2, 0)];
    event.preventDefault();
    const anchor = next.element.querySelector('.rule-marker a');
    anchor?.focus({ preventScroll: true });
    next.element.scrollIntoView({ block: 'start' });
    acquire(next.element);
    notify(`${next.id} · ${visible.indexOf(next) + 1} of ${visible.length}`);
  });

  // Local navigation scroll-spy. It also advances the spine (spineAdvance): the
  // rail's fill is scaled to the current stop's centre, measured on the rail the
  // stylesheet draws, so the fill ends on the stop even where a title wraps. The
  // first placement is not animated; the spine goes live on the next frame.
  if (navItems.size) {
    const links = new Map([...navItems].map(([id, item]) => [id, item.querySelector('a')]));
    const rail = document.querySelector('.local-nav ol');
    let current = null;
    const advance = () => {
      if (!current) return;
      const inset = Number.parseFloat(getComputedStyle(rail, '::before').insetBlockStart) || 0;
      const length = rail.clientHeight - 2 * inset;
      const reach = current.offsetTop + current.offsetHeight / 2 - inset;
      rail.style.setProperty('--spine-progress', length > 0 ? Math.min(Math.max(reach / length, 0), 1).toFixed(4) : '0');
      if (!rail.dataset.spine) requestAnimationFrame(() => (rail.dataset.spine = 'live'));
    };
    new ResizeObserver(advance).observe(rail);
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          for (const link of links.values()) link.removeAttribute('aria-current');
          current = links.get(entry.target.id) ?? current;
          current?.setAttribute('aria-current', 'location');
        }
        advance();
      },
      { rootMargin: '-20% 0px -65% 0px' },
    );
    for (const id of links.keys()) {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    }
  }
}
