import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import { logicalPropertyViolations, motionPropertyViolations, stylesheetSources, undefinedCustomProperties } from './verify.js';
import product, { products } from '../src/site/product.js';
import { previousRelease, ruleChanges, wordDiff } from '../src/site/rule-changes.js';
import { STYLE_SHEETS, sheetsFor } from '../src/site/stylesheets.js';

const outputs = generatedOutputs();
const html = [...outputs].filter(([path]) => path.endsWith('.html'));
// Every route the site client runs on: the document shells, not library previews.
const shells = html.filter(([, page]) => page.includes('src="/assets/site.js"'));

const of = (changes, kind) => [...changes].filter(([, change]) => change === kind).map(([id]) => id).sort();
const archived = (version) => products.find((candidate) => !candidate.isLatest && candidate.version === version);

// web-ui's own component sheets, which the site links but does not author.
const COMPONENT_SHEETS = ['craft', 'components', 'instruments', 'select'];

test('a release reports exactly the rules it added and revised, by stable ID', () => {
  // 2.4.0 keeps no revisions record, so every rewrite in it reads as revised.
  const v240 = archived('2.4.0');
  assert.equal(previousRelease(v240, products)?.version, '2.3.0');
  const before = ruleChanges(v240, previousRelease(v240, products));
  assert.equal(before.since, '2.3.0');
  assert.deepEqual(of(before.changes, 'new'), ['A14', 'A15', 'C28', 'C32', 'M15', 'M16', 'P12', 'P13', 'W13', 'W14']);
  assert.deepEqual(of(before.changes, 'revised'), ['C22', 'W03']);
  // C02 names the release's own version; that alone is not a change.
  assert(!before.changes.has('C02'));
  assert.deepEqual(
    before.diffs.get('C22').flatMap(({ ops }) => ops.filter((op) => op.type !== 'same').map((op) => `${op.type}:${op.text}`)),
    ['remove:cosmos/.', 'add:design-spec/.'],
  );
  assert.deepEqual(ruleChanges(products.at(-1), null).changes, new Map());

  // 2.5.0 declares the kind of each rewrite (S04): C02 lost its version number
  // and kept its meaning (S03), P13 gained a requirement, and three rules were
  // retired into the rules that now hold them (R01).
  const previous = previousRelease(product, products);
  assert.equal(previous?.version, '2.4.0');
  const { since, changes } = ruleChanges(product, previous);
  assert.equal(since, '2.4.0');
  // The living layer (plan 0003) adds ten rules and revises the four that held
  // the visuals back: C10, C17, C18 and C27, with C31 rewritten again. Component
  // craft (plan 0004) adds C42 to C44 and P15 and revises C18 and C27 again, and the icon
  // set (plan 0007) revises C25, and the SIMT typefaces revise C07.
  assert.deepEqual(of(changes, 'new'), ['A16', 'A17', 'C33', 'C34', 'C35', 'C36', 'C37', 'C38', 'C39', 'C40', 'C41', 'C42', 'C43', 'C44', 'M17', 'P14', 'P15', 'W15']);
  assert.deepEqual(of(changes, 'revised'), ['C06', 'C07', 'C10', 'C13', 'C17', 'C18', 'C22', 'C25', 'C27', 'C31', 'M13', 'P05', 'P13']);
  assert.deepEqual(of(changes, 'reworded'), ['C02', 'C32', 'P10']);
  assert.deepEqual(of(changes, 'retired'), ['C28', 'M16', 'P12']);
});

test('a release that keeps a revisions record must declare every rewrite', () => {
  const previous = previousRelease(product, products);
  const declaring = (revisions) => ({ ...product, spec: { ...product.spec, release: { ...product.spec.release, revisions } } });
  assert.throws(() => ruleChanges(declaring({ C02: 'editorial' }), previous), /differs from 2\.4\.0 in C02, C06, C07, C10, C13, C17, C18, C22, C25, C27, C31, C32, M13, P05, P10, P13/);
  assert.throws(() => ruleChanges(declaring({ ...product.spec.release.revisions, C01: 'editorial' }), previous), /C01/);
  // A rule that leaves without a tombstone is a broken address (C22, R01).
  const { C28: _kept, ...retired } = product.spec.release.retired;
  const dropping = { ...product, spec: { ...product.spec, release: { ...product.spec.release, retired } } };
  assert.throws(() => ruleChanges(dropping, previous), /drops C28, which 2\.4\.0 publishes, without retiring it/);
});

test('the word diff puts a removal before its replacement and trims long context', () => {
  const ops = wordDiff('one two three four five six seven eight nine ten old end', 'one two three four five six seven eight nine ten new end', 2);
  assert.deepEqual(
    ops.map((op) => op.type),
    ['same', 'remove', 'add', 'same'],
  );
  assert.equal(ops[0].text, '… nine ten ');
  assert.equal(ops[1].text, 'old');
  assert.equal(ops[2].text, 'new');
});

test('changed rules carry a badge, and a revision carries its diff', () => {
  const ruleIn = (path) => (id) => outputs.get(path).match(new RegExp(`<li class="rule" id="${id}"[\\s\\S]*?</li>`))?.[0] ?? '';
  const archive = ruleIn('v/2.4.0/common/index.html');
  assert.match(archive('c28'), /data-change="new"/);
  assert.match(archive('c22'), /data-change="revised"/);
  assert.match(archive('c22'), /<details class="rule-diff">[\s\S]*<del>cosmos\/\.<\/del>[\s\S]*<ins>design-spec\/\.<\/ins>/);
  assert.doesNotMatch(archive('c02'), /data-change=/);
  assert.match(outputs.get('v/2.4.0/common/index.html'), /data-since="2\.3\.0"/);
  // The current release badges an editorial rewrite as Reworded, and the label,
  // not only the dashed border, carries the difference.
  const common = ruleIn('common/index.html');
  assert.match(common('c02'), /data-change="reworded">Reworded<span class="visually-hidden"> since 2\.4\.0/);
  assert.match(common('c02'), /<details class="rule-diff">/);
  assert.match(ruleIn('web-page/index.html')('p13'), /data-change="revised">Revised</);
  assert.match(outputs.get('common/index.html'), /data-since="2\.4\.0"/);
  assert.match(outputs.get('common/index.html'), /12 new, 10 revised, 2 reworded, 1 retired since 2\.4\.0/);
  // The archived release has no predecessor, so it shows no change marks.
  assert.doesNotMatch(outputs.get('v/2.3.0/common/index.html'), /data-change=/);
});

test('every page can open site-wide search over its own version', () => {
  assert(shells.length >= 40, `only ${shells.length} document shells`);
  for (const [path, page] of shells) {
    const trigger = page.match(/<button[^>]*data-palette-open[^>]*>/)?.[0];
    assert(trigger, path);
    assert.match(trigger, /aria-haspopup="dialog"/, path);
    assert.match(trigger, /aria-keyshortcuts="Meta\+K Control\+K \/"/, path);
    const index = trigger.match(/data-palette-index="([^"]+)"/)[1];
    const expected = path.startsWith('v/') ? `/${path.split('/').slice(0, 2).join('/')}/search.json` : '/search.json';
    assert.equal(index, expected, path);
    assert(outputs.has(index.slice(1)), `${path}: ${index}`);
  }
});

test('copy controls are real buttons, so Enter and Space work', () => {
  for (const [path, page] of html) {
    assert.doesNotMatch(page, /<li[^>]*role="button"/, path);
    for (const [tag] of page.matchAll(/<[a-z]+[^>]*data-copy-token[^>]*>/g)) assert.match(tag, /^<button type="button"/, `${path}: ${tag}`);
  }
  // 2.5.0 publishes twelve light jobs: the sheen and the lantern joined (plan 0004).
  assert.equal((outputs.get('index.html').match(/<button type="button" class="light-copy"/g) ?? []).length, 12);
  assert.equal((outputs.get('v/2.4.0/index.html').match(/<button type="button" class="light-copy"/g) ?? []).length, 8);
});

test('the page transition follows the site motion tier from the first frame', () => {
  for (const [path, page] of shells) {
    const head = page.match(/<head><meta charset="UTF-8"><script>([\s\S]*?)<\/script>/)?.[1] ?? '';
    assert.match(head, /addEventListener\('pageswap',v\);addEventListener\('pagereveal',v\)/, path);
    // Static skips routeChange; Reduced keeps it as an opacity resolve; a traversal back is typed.
    assert.match(head, /if\(r\.dataset\.motion=='static'\)\{t\.skipTransition\(\);return\}/, path);
    assert.match(head, /addEventListener\('unhandledrejection',function\(e\)\{var x=e\.reason;if\(x&&x\.name=='AbortError'&&\/ransition\/\.test\(x\.message\)\)e\.preventDefault\(\)\}\)/, path);
    assert.match(head, /e\.type=='pagereveal'&&a&&a\.from&&a\.entry\.index<a\.from\.index\)t\.types\.add\('back'\)/, path);
  }
  const core = readFileSync(new URL('../dist/styles/site.css', import.meta.url), 'utf8');
  assert.match(core, /::view-transition-old\(root\)\s*\{\s*animation: route-depart var\(--motion-context\) var\(--ease-exit\) both;/);
  assert.match(core, /::view-transition-new\(root\)\s*\{\s*animation: route-arrive var\(--motion-context\) var\(--ease-emphasis\) both;/);
  assert.match(core, /html\[data-motion='reduced'\]::view-transition-old\(root\)\s*\{\s*animation: route-resolve-out var\(--motion-feedback\)/);
  // No tier gates the transition on the reader's preference alone: Reduced has a form of its own.
  assert.doesNotMatch(core, /prefers-reduced-motion: no-preference\)\s*\{\s*@view-transition/);
});

test('the agent brief quotes each part its own delivery budget', () => {
  const rowOf = (file) => outputs.get(file).split('\n').find((line) => line.startsWith('| Delivery budgets'));
  for (const file of ['simt-design-skill.md', 'v/2.4.0/simt-design-skill.md', 'v/2.3.0/simt-design-skill.md']) {
    assert.match(rowOf(file) ?? '', /\| P09, A11 \|$/, file);
    // The documentation site's own budgets are not a product constraint.
    assert.doesNotMatch(outputs.get(file), /JS ≤ 6144 B/, file);
  }
  // From 2.5.0 the row reads metrics.delivery (S02); earlier releases quote the rule.
  const { webPage, webApp } = product.spec.tokens.metrics.delivery;
  assert.match(rowOf('simt-design-skill.md'), new RegExp(`Web page: JS ≤ ${webPage.initialJsGzipKiB} KiB gzip, CSS ≤ ${webPage.cssGzipKiB} KiB gzip`));
  assert.match(rowOf('simt-design-skill.md'), new RegExp(`Web app: JS ≤ ${webApp.initialJsGzipKiB} KiB gzip with the map engine deferred`));
  for (const file of ['v/2.4.0/simt-design-skill.md', 'v/2.3.0/simt-design-skill.md']) {
    assert.match(rowOf(file), /Web page: Target ≤30KiB gzip initial JavaScript/, file);
    assert.match(rowOf(file), /Web app: Target ≤180KiB gzip initial app JavaScript/, file);
  }
});

test('stylesheet guards catch an undefined token and a physical property', () => {
  assert.deepEqual(undefinedCustomProperties([['a.less', '.a { box-shadow: var(--shadow-ambient); }']]), ['--shadow-ambient']);
  assert.deepEqual(undefinedCustomProperties([['a.less', ':root { --x: 1px; } .a { inset: var(--x); }']]), []);
  assert.deepEqual(undefinedCustomProperties([['a.less', '.a { inset: var(--y, 0); }']]), []);
  assert.deepEqual(logicalPropertyViolations([['styles/site/x.less', '.a { margin-left: 4px; }']]), ['styles/site/x.less must use logical box properties']);
  assert.deepEqual(undefinedCustomProperties(), []);
  assert.deepEqual(logicalPropertyViolations(), []);
});

test('transitions and keyframes spend transform and opacity, and clip-path and filter only on their own layer (C18, C31)', () => {
  const check = (source) => motionPropertyViolations([['x.less', source]]);
  assert.deepEqual(check('.a { transition: background-color 150ms var(--ease-standard); }'), ['x.less: transition on background-color']);
  assert.deepEqual(check('.a { transition-property: opacity, padding; }'), ['x.less: transition on padding']);
  assert.deepEqual(check('@keyframes glow { from { box-shadow: 0 0 4px gold; } to { opacity: 0; } }'), ['x.less: @keyframes glow animates box-shadow']);
  // Easing functions carry commas of their own; a dialog may hand display and overlay to the transition.
  assert.deepEqual(check('.a { transition: opacity 150ms cubic-bezier(0.2, 0, 0.2, 1), translate 300ms var(--ease-exit); }'), []);
  assert.deepEqual(check('.a { transition: display 300ms allow-discrete, overlay 300ms allow-discrete, opacity 300ms; }'), []);
  assert.deepEqual(check('// transition: color 1s;\n.a { transition: none; }'), []);
  assert.deepEqual(check('.a { transition-property: opacity, overlay !important; }'), []);
  assert.deepEqual(check('.a { transition-property: opacity, color !important; }'), ['x.less: transition on color']);
  // 2.5.0's layer-only properties: on an isolated layer or a view-transition snapshot, nowhere else.
  assert.deepEqual(check('.a { transition: clip-path 300ms; }'), ['x.less: transition on clip-path outside an isolated layer']);
  assert.deepEqual(check('.a { isolation: isolate; transition: clip-path 300ms var(--spring-bouncy); }'), []);
  assert.deepEqual(check('.a { will-change: clip-path; transition: filter 300ms; }'), ['x.less: transition on filter outside an isolated layer']);
  assert.deepEqual(check('::view-transition-new(root) { animation: reveal 400ms; } @keyframes reveal { from { clip-path: circle(0); } }'), []);
  assert.deepEqual(check('.a { animation: reveal 1s; } @keyframes reveal { from { clip-path: circle(0); } }'), ['x.less: @keyframes reveal animates clip-path outside an isolated layer']);
  assert.deepEqual(check('@keyframes unused { from { filter: blur(2px); } }'), ['x.less: @keyframes unused animates filter outside an isolated layer']);
  assert.deepEqual(motionPropertyViolations(), []);
});

test('the motion tier is one pill pattern wherever a reader can choose it', () => {
  const pages = shells.filter(([, page]) => page.includes('data-set-motion'));
  assert(pages.some(([path]) => path === 'index.html'));
  assert(pages.some(([path]) => path === 'common/index.html'));
  assert(pages.some(([path]) => path.startsWith('gallery/') && path !== 'gallery/index.html'));
  for (const [path, page] of pages) {
    assert(!page.includes('name="motion"'), `${path} still renders motion radios`);
    for (const group of page.match(/(?:<button[^>]*data-set-motion[^>]*>[^<]*<\/button>)+/g)) {
      const tiers = [...group.matchAll(/data-set-motion="(\w+)"/g)].map(([, tier]) => tier);
      assert.deepEqual(tiers, ['system', 'reduced', 'static'], path);
    }
  }
});

test('the common part opens with its own summary, not the overview specimen', () => {
  const common = outputs.get('common/index.html');
  const hero = common.match(/<section class="part-hero">[\s\S]*?<\/section>/)[0];
  assert(hero.includes('specimen-summary'));
  assert(!hero.includes('specimen-common'));
  const rules = [...common.matchAll(/<li class="rule[^"]*" id="c\d+"/g)].length;
  assert(rules > 0);
  assert(hero.includes(`<strong>${rules}</strong> rules`));
  const levels = [...hero.matchAll(/class="level-(?:must|should|may)">\w+ <b>(\d+)<\/b>/g)].reduce((sum, [, n]) => sum + Number(n), 0);
  assert.equal(levels, rules);
  for (const [, id] of hero.matchAll(/<a href="#([\w-]+)">/g)) assert(common.includes(`id="${id}"`), `#${id} resolves`);
  assert(hero.includes('href="/common?changed=1"'));
});

// The navigation strip of a page: its part-map tab, that tab's panel and the rest.
const linksIn = (markup) => [...markup.matchAll(/<a href="([^"]*)"( aria-current="page")?>([\s\S]*?)<\/a>/g)].map(([, href, current, label]) => ({ href, current: Boolean(current), label: label.replace(/<svg[\s\S]*?<\/svg>|<\/?span>/g, '') }));
function stripOf(page) {
  const [, strip] = page.match(/<nav class="platform-nav" aria-label="Design parts">([\s\S]*?)<\/nav>/);
  const [, trigger, panel, rest] = strip.match(/^(<button[\s\S]*?<\/button>)(<div id="part-map"[\s\S]*<\/div>)([\s\S]*)$/);
  return { trigger, panel, rest: linksIn(rest) };
}

test('the specification parts share one tab, whose map holds them all and names where the reader is', () => {
  for (const [path, page] of shells) {
    const edition = products.find((p) => !p.isLatest && path.startsWith(`${p.basePath.slice(1)}/`)) ?? product;
    const { pages } = edition.spec;
    const at = (slug) => (slug ? `${edition.basePath}/${slug}` : edition.basePath || '/');
    const { trigger, panel, rest } = stripOf(page);
    assert.match(trigger, /^<button type="button" popovertarget="part-map"[^>]*>Specification/, path);
    assert.match(panel, /^<div id="part-map" class="part-map" popover>/, path);
    assert.deepEqual(rest.map(({ label }) => label), [edition.isLatest && 'Libraries', 'Gallery', edition.isLatest && 'Font', edition.isLatest && 'Icons', edition.spec.living && 'Lab'].filter(Boolean), path);
    const parts = [{ href: at(), label: 'Overview' }, ...pages.map((p) => ({ href: at(p.slug), label: `${p.number} ${p.label}` }))];
    assert.deepEqual(linksIn(panel).map(({ href, label }) => ({ href, label })), parts, path);

    const route = `/${path.replace(/\/?index\.html$/, '')}`;
    const here = parts.find(({ href }) => href === route);
    const current = linksIn(panel).filter((link) => link.current);
    assert.deepEqual(current.map(({ href }) => href), here ? [here.href] : [], path);
    if (here) {
      assert(trigger.includes(` aria-current="true">Specification <span>${here.label}</span></button>`), `${path}: the tab names the location`);
      assert(!rest.some((link) => link.current), path);
    } else {
      assert(trigger.endsWith('popovertarget="part-map">Specification</button>'), `${path}: the tab claims no location`);
      assert.equal(rest.filter((link) => link.current).length, 1, path);
    }
  }
});

const linkedSheets = (page) => [...page.matchAll(/<link rel="stylesheet" href="\/styles\/([\w-]+)\.css">/g)].map(([, name]) => name);

test('each route links the core and only the feature sheets its body holds', () => {
  // The overview's hero actions are crafted actions (plan 0004), so it links the craft sheet.
  assert.deepEqual(linkedSheets(outputs.get('index.html')), ['site', 'stage', 'overview', 'craft']);
  assert.deepEqual(linkedSheets(outputs.get('common/index.html')), ['site', 'stage', 'part']);
  assert.deepEqual(linkedSheets(outputs.get('v/2.3.0/watch-app/index.html')), ['site', 'stage', 'part']);
  // A gallery of crafted components links the craft sheet before its own, and the actions family holds the dock.
  assert.deepEqual(linkedSheets(outputs.get('gallery/actions/index.html')), ['site', 'craft', 'components', 'gallery']);
  assert.deepEqual(linkedSheets(outputs.get('v/2.4.0/gallery/actions/index.html')), ['site', 'gallery']);
  assert.deepEqual(linkedSheets(outputs.get('libraries/index.html')), ['site']);
  // A select in the page brings web-ui's own sheet, and only where one is shown.
  assert.deepEqual(linkedSheets(outputs.get('gallery/inputs/index.html')), ['site', 'craft', 'components', 'select', 'gallery']);
  // The font page's actions are crafted, and its specimens are its own sheet.
  assert.deepEqual(linkedSheets(outputs.get('font/index.html')), ['site', 'craft', 'font']);
  // The Icons page places a field and a dialog, then its own list.
  assert.deepEqual(linkedSheets(outputs.get('icons/index.html')), ['site', 'craft', 'components', 'icons']);
  // The palette's sheet arrives with the palette, on intent, never with a page.
  for (const [path, page] of shells) assert(!linkedSheets(page).includes('palette'), path);
  assert.deepEqual(sheetsFor('<main class="spec-content">'), ['part']);
  assert.deepEqual(sheetsFor('<p class="spec-contents">'), []);
});

test('every stylesheet keeps its rules inside the declared cascade layers', () => {
  for (const name of ['site', ...STYLE_SHEETS.map((sheet) => sheet.name)]) {
    const css = readFileSync(new URL(`../dist/styles/${name}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert(css.trimStart().startsWith('@layer site, modes;'), `${name}.css declares the layer order first`);
    const heads = [];
    let depth = 0;
    let head = '';
    for (const ch of css) {
      if (ch === '{') {
        if (depth === 0) heads.push(head.trim());
        depth += 1;
        head = '';
      } else if (ch === '}') {
        depth -= 1;
        head = '';
      } else if (ch === ';' && depth === 0) {
        heads.push(head.trim());
        head = '';
      } else if (depth === 0) head += ch;
    }
    assert.deepEqual(heads.filter((statement) => !statement.startsWith('@layer')), [], `${name}.css has no unlayered rule`);
  }
});

// How many blur regions a route spends is verify.js's per-window count against
// C40's budget. What each one blurs by is fixed here: a published material's
// backdrop, which carries its blur and its tone clamp together and resolves to
// none wherever the material must be opaque (C10, C37). A bare blur has no clamp.
test('every blur is a published material’s backdrop: frost for the header, glass for the dock (C10, C37)', () => {
  const blurs = [];
  for (const [path, raw] of stylesheetSources().filter(([path]) => path.startsWith('styles/site/'))) {
    const source = raw.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, selector, value] of source.matchAll(/([^{};/]+)\{[^{}]*?(?<!-webkit-)backdrop-filter:\s*([^;]+);/g))
      if (value !== 'none') blurs.push([path, selector.trim(), value]);
  }
  assert.deepEqual(blurs, [
    ['styles/site/chrome.less', '.design-header', 'var(--material-frost-backdrop)'],
    ['styles/site/lab-sections.less', '.lab-pane', 'var(--pane-backdrop)'],
    ['styles/site/lab.less', '.lab-dock', 'var(--material-glass-backdrop)'],
  ]);
  // The lab pane's alias only ever takes a material's backdrop, or none.
  const lab = stylesheetSources().find(([path]) => path === 'styles/site/lab-sections.less')[1];
  for (const material of ['solid', 'frost', 'glass', 'veil']) assert(lab.includes(`--pane-backdrop: var(--material-${material}-backdrop);`), `the lab pane can wear ${material}`);
  for (const [, value] of lab.matchAll(/--pane-backdrop:\s*([^;]+);/g)) assert.match(value, /^(?:none|var\(--material-(?:solid|frost|glass|veil)-backdrop\))$/);
  const chrome = stylesheetSources().find(([path]) => path === 'styles/site/chrome.less')[1];
  assert.match(chrome, /\.design-header \{[^}]*background: var\(--material-frost\);/);
  // The library's scroll-to-top brings a blur of its own; the site takes it away.
  assert.match(chrome, /\.scroll-to-top \{[^}]*\bbackdrop-filter: none;/);
  // A surface of the site's own needs the site's text colour on it: the library's
  // fallback is pale, and unreadable on a light theme.
  assert.match(chrome, /\.scroll-to-top \{[^}]*--scroll-top-background: [^;]+;\s*--scroll-top-color: var\(--ink\);/);
});

const builtSheet = (name) => readFileSync(new URL(`../dist/styles/${name}.css`, import.meta.url), 'utf8');

test('Reduced keeps opacity at the feedback duration and Static keeps nothing (C17)', () => {
  const core = builtSheet('site');
  assert.match(core, /html\[data-motion='static'\] \*,[^{]*\{\s*animation: none !important;\s*transition: none !important;/);
  assert.match(core, /html\[data-motion='reduced'\]\s*\{\s*--motion-state: var\(--motion-feedback\);\s*--motion-context: var\(--motion-feedback\);/);
  assert.match(core, /html\[data-motion='reduced'\] \*,[^{]*\{\s*animation: none !important;\s*transition-property: opacity, display, overlay !important;/);
  // The reader's own preference under System is the Reduced tier, not Static.
  assert.match(core, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*html\[data-motion='system'\]\s*\{\s*--motion-state: var\(--motion-feedback\);/);
  assert.doesNotMatch(core, /filmstrip-progress\)/, 'no element needs an exemption from Reduced');
});

test('spineAdvance: the section rail scales to the current stop and the part marker travels', () => {
  const part = builtSheet('part');
  assert.match(part, /\.local-nav ol::after\s*\{[^}]*transform-origin: 50% 0;\s*transform: scaleY\(var\(--spine-progress, 0\)\);/);
  // The first placement does not animate; the transitions arm once the spine is live.
  assert.match(part, /\.local-nav ol\[data-spine='live'\]::after\s*\{\s*transition: transform var\(--motion-state\) var\(--ease-standard\);/);
  assert.match(part, /\.local-nav ol\[data-spine='live'\] a::after\s*\{\s*transition: opacity var\(--motion-state\)/);
  const tools = readFileSync(new URL('../client/spec-tools.js', import.meta.url), 'utf8');
  assert.match(tools, /rail\.style\.setProperty\('--spine-progress'/);
  assert.doesNotMatch(tools, /addEventListener\('scroll'/, 'the scroll-spy drives the spine, not a scroll listener');
  const core = builtSheet('site');
  assert.match(core, /\.platform-nav > \[aria-current\]::after\s*\{[^}]*inline-size: 24px;[^}]*view-transition-name: part-marker;/);
  assert.match(core, /::view-transition-group\(part-marker\)[^{]*\{\s*animation-duration: var\(--motion-state\);/);
  assert.match(core, /html\[data-motion='reduced'\]::view-transition-group\(part-marker\)\s*\{\s*animation: none !important;/);
});

test('listReveal: arrivals travel a bent arc, eight at most, inside one feedback duration', () => {
  const core = builtSheet('site');
  assert.match(core, /--reveal-travel: calc\(var\(--motion-feedback\) \* 0\.6\);\s*--reveal-step: calc\(var\(--motion-feedback\) \* 0\.4 \/ 7\);/, 'seven steps and one travel make one feedback duration');
  assert.match(core, /\[data-reveal\]\s*\{[^}]*transition: opacity var\(--reveal-travel\) var\(--ease-emphasis\) var\(--reveal-delay\), translate var\(--reveal-travel\) var\(--ease-emphasis\) var\(--reveal-delay\), transform var\(--reveal-travel\) var\(--ease-standard\) var\(--reveal-delay\);/);
  assert.match(core, /@starting-style\s*\{\s*\[data-reveal\]\s*\{\s*opacity: 0;\s*translate: -12px 0;\s*transform: translateY\(8px\);/);
  const find = readFileSync(new URL('../client/find.js', import.meta.url), 'utf8');
  assert.match(find, /export const REVEAL_LIMIT = 8;/);
  assert.match(find, /for \(const element of scope\.querySelectorAll\('\[data-reveal\]'\)\)/, 'an earlier arrival is cleared');
  const tools = readFileSync(new URL('../client/spec-tools.js', import.meta.url), 'utf8');
  assert.match(tools, /apply\(\{ syncUrl: false, arrive: false \}\);/, 'a filter restored on load does not move');
  const palette = readFileSync(new URL('../client/palette.js', import.meta.url), 'utf8');
  assert.match(palette, /reveal\(options\.filter\(\(node, at\) => !listed\.has\(resultKey\(results\[at\]\)\)\), list\);/, 'only results a query adds arrive');
});

test('targetAcquired: a pressed choice or a reached rule locks on once, per tier', () => {
  const core = builtSheet('site');
  assert.match(core, /@keyframes target-acquired\s*\{\s*0%\s*\{\s*opacity: 0;\s*transform: scale\(var\(--acquire-from\)\);/);
  assert.match(core, /\.is-acquired::after\s*\{[^}]*opacity: 0;\s*animation: target-acquired var\(--motion-state\) var\(--ease-emphasis\) 1;/);
  assert.match(core, /html\[data-motion='reduced'\] \.is-acquired::after\s*\{\s*animation: target-acquired-resolve var\(--motion-feedback\) var\(--ease-standard\) 1 !important;/);
  const site = readFileSync(new URL('../client/site.js', import.meta.url), 'utf8');
  // Only a pill a click turned from unpressed to pressed is acquired: never a load, a restore or a re-click.
  assert.match(site, /pressing = pill && pill\.getAttribute\('aria-pressed'\) !== 'true' \? pill : null;\n\}, \{ capture: true \}\);/);
  assert.match(site, /if \(pressing\?\.getAttribute\('aria-pressed'\) === 'true'\) acquire\(pressing\);/);
  const shared = readFileSync(new URL('../client/shared.js', import.meta.url), 'utf8');
  assert.match(shared, /export function acquire\(element\) \{[\s\S]*?if \(motion\.effective === 'static'\) return;/);
  // The reached rule keeps a static rim: the gradient where the profile runs it, the flat boundary role where it does not.
  assert.match(builtSheet('part'), /:is\(\.rule, \.tombstone\):target::before\s*\{[^}]*background: linear-gradient\(var\(--hull\), var\(--hull\)\) padding-box, var\(--gradient-rim\) border-box, linear-gradient\(var\(--boundary\), var\(--boundary\)\) border-box;/);
});

test('sheetRise: the palette arrives and departs on its own curves, scrim and surface together', () => {
  const palette = builtSheet('palette');
  // Opacity, display and overlay come first, the order the Reduced tier keeps, so a narrowed list pairs with the right timings.
  assert.match(palette, /\.palette\s*\{[^}]*transition: opacity var\(--motion-state\) var\(--ease-emphasis\), display var\(--motion-state\) allow-discrete, overlay var\(--motion-state\) allow-discrete, translate var\(--motion-state\) var\(--ease-emphasis\);/);
  assert.match(palette, /\.palette:not\(\[open\]\)\s*\{\s*opacity: 0;\s*translate: 0 -16px;\s*transition-timing-function: var\(--ease-exit\);/);
  assert.match(palette, /\.palette::backdrop\s*\{[^}]*transition: opacity var\(--motion-state\) var\(--ease-emphasis\), display var\(--motion-state\) allow-discrete, overlay var\(--motion-state\) allow-discrete;/);
  assert.match(palette, /\.palette:not\(\[open\]\)::backdrop\s*\{\s*opacity: 0;\s*transition-timing-function: var\(--ease-exit\);/);
  const core = builtSheet('site');
  assert.match(core, /html\[data-motion='static'\] \*::after,\s*html\[data-motion='static'\] \*::backdrop\s*\{/, 'Static reaches the scrim');
});

test('apertureMorph: one anchor per name on each page, named only in the Full tier', () => {
  const core = builtSheet('site');
  assert.match(core, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html:not\(\[data-motion='reduced'\]\) :is\(\.platform-feature \.specimen, \.part-hero \.specimen, \.gallery-family strong, \.gallery-hero h1\)\s*\{\s*view-transition-name: var\(--aperture, none\);\s*view-transition-class: aperture;/);
  assert.match(core, /::view-transition-old\(\*\.aperture\):only-child\s*\{\s*animation: route-depart/, 'an anchor with no counterpart leaves with its page');
  assert.match(core, /html:active-view-transition-type\(back\)::view-transition-group\(\*\.aperture\)\s*\{\s*animation-timing-function: var\(--ease-exit\);/);
  const index = outputs.get('gallery/index.html');
  const names = [...index.matchAll(/style="--aperture:(family-[a-z-]+)"/g)].map(([, name]) => name);
  assert(names.length >= 2);
  assert.equal(new Set(names).size, names.length, 'each family card carries its own name');
  for (const name of names) {
    const family = outputs.get(`gallery/${name.slice('family-'.length)}/index.html`);
    assert.equal((family.match(/--aperture:/g) ?? []).length, 1, name);
    assert.match(family, new RegExp(`<h1 style="--aperture:${name}">`), name);
  }
});

test('horizonSweep: the reading band is scroll-linked in every tier and drawn in every profile', () => {
  const core = builtSheet('site');
  assert.match(core, /@supports \(animation-timeline: scroll\(\)\)\s*\{\s*\.design-header::after\s*\{[^}]*background-color: var\(--accent-text, var\(--ink\)\);\s*background-image: var\(--gradient-spectrum\);[^}]*animation-timeline: scroll\(root block\);/);
  assert.match(core, /html\[data-motion\] \.design-header::after\s*\{\s*animation: design-read-progress linear both !important;\s*animation-timeline: scroll\(root block\) !important;/, 'the tier blankets leave the band running');
  assert.doesNotMatch(core, /:root:not\(\[data-motion='reduced'\]\):not\(\[data-motion='static'\]\) \.design-header::after/);
  // Watch ambient publishes no ember, gold or accent: the motion surfaces fall back to the text role.
  assert.match(core, /view-transition-name: part-marker;/);
  assert.match(core, /background: var\(--ember, var\(--ink\)\);\s*view-transition-name: part-marker;/);
  assert.match(core, /border: 1px solid var\(--gold, var\(--ink\)\);/);
  assert.match(builtSheet('part'), /\.local-nav ol::after\s*\{\s*background: var\(--ember, var\(--ink\)\);/);
});

test('dataStale and instrumentDetent: the heading ages once, quietly, and the lock pulses to the published scale', () => {
  const sheet = builtSheet('overview');
  assert.match(sheet, /\.lab-dial-readout strong\s*\{\s*transition: opacity var\(--motion-feedback\) var\(--ease-standard\);/);
  assert.match(sheet, /\.lab-dial-readout\[data-stale\] strong\s*\{\s*opacity: 0\.75;/);
  assert.match(sheet, /@keyframes design-detent\s*\{\s*0%\s*\{\s*transform: scale\(1\);\s*\}\s*45%\s*\{\s*transform: scale\(1\.06\);/);
  assert.match(builtSheet('site'), /html\[data-motion='reduced'\] \.lab-instrument\[data-locked='true'\] \[data-lab-target\] circle:first-child\s*\{\s*animation: design-detent-resolve/);
  const source = readFileSync(new URL('../client/observatory.js', import.meta.url), 'utf8');
  assert.match(source, /const STALE_AFTER = 30_000;/);
  assert.match(source, /textContent: 'Stale · 30 s'/);
  assert.match(source, /\$\{staleLabel \? ', stale reading' : ''\}/);
  // Never a pulse or a repeat: the timer arms only on a fresh reading.
  assert.doesNotMatch(source, /setInterval/);
});

test('the root field is one fixed layer, and the overview keeps one nebula (C27)', () => {
  const core = builtSheet('site');
  assert.match(core, /html::before\s*\{\s*content: '';\s*position: fixed;\s*inset: 0;\s*z-index: -1;\s*background-image: var\(--gradient-field\);\s*pointer-events: none;/);
  assert.match(core, /body\s*\{\s*margin: 0;[^}]*\}/);
  assert.doesNotMatch(core.match(/body\s*\{\s*margin: 0;[^}]*\}/)[0], /background/, 'the body leaves the layer visible');
  assert.match(core, /@media print\s*\{[^@]*html::before\s*\{\s*display: none;/);
  assert.match(core, /@media \(forced-colors: active\)\s*\{[^@]*html::before\s*\{\s*display: none;/);
  const overview = builtSheet('overview');
  assert.match(overview, /\.lab-dial-stage\s*\{[^}]*background-image: var\(--gradient-field\);/);
  assert.doesNotMatch(overview.match(/\.lab-dial-stage\s*\{[^}]*\}/)[0], /gradient-nebula/);
});

const PRESSABLE = ":where(button, .button, .pill, .header-download, .gallery-family a, .text-link):not(.scroll-to-top, :disabled, [aria-disabled='true'])";
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The transition a selector ends up with when a sheet declares it more than
// once: the last one outside every at-rule. A declaration inside @media or
// @supports holds only sometimes, so it never counts as a replacement.
function settledTransition(css, selector) {
  const unconditional = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@[\w-]+[^{};]*\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
  const rules = [...unconditional.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, at]) => at.trim() === selector);
  return rules.flatMap(([, , body]) => [...body.matchAll(/(?<![\w-])transition:\s*([^;}]+)/g)].map(([, value]) => value.trim())).at(-1);
}

test('contactPress: contact sinks in the frame it lands, and only the release travels', () => {
  const core = builtSheet('site');
  // The resting rule carries the release: scale and translate over feedback on the standard curve.
  assert.match(core, new RegExp(`${literal(PRESSABLE)}\\s*\\{\\s*transition: scale var\\(--motion-feedback\\) var\\(--ease-standard\\), translate var\\(--motion-feedback\\) var\\(--ease-standard\\);`));
  // Contact zeroes the duration, so the sink lands at once.
  assert.match(core, new RegExp(`${literal(PRESSABLE)}:active\\s*\\{\\s*translate: 0 1px;\\s*scale: 0\\.98;\\s*transition-duration: 0s;`));
  assert.match(core, /\.palette-option\s*\{\s*transition: scale var\(--motion-feedback\) var\(--ease-standard\);/);
  assert.match(core, /\.palette-option:active\s*\{\s*scale: 0\.99;\s*transition-duration: 0s;/);
  assert.match(core, /\.button-primary:active\s*\{[^}]*box-shadow: none;/, 'the primary action drops its shadow on press');
  // Only contactPress transitions scale. Translate travels for the press release, the arrivals (listReveal),
  // the toast and the palette sheet (sheetRise), the depth planes of the home hero and the lab
  // (parallaxDrift), and the lab dock's icons, never the buttons that hold them (magneticPull); nothing else.
  // The craft sheet is the reference implementation of C43, where a crafted
  // component's own surface, thumb or glyph travels; everything it moves is a
  // crafted component, and the site's own sheets keep the closed list below.
  for (const [, selector] of `${COMPONENT_SHEETS.map(builtSheet).join('')}`.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*transition:[^;{}]*?\b(?:scale|translate)\b/g))
    assert.match(selector.trim(), /^\.simt[\w-]+|\s\.simt[\w-]+/, `craft: ${selector.trim()} moves something that is not a crafted component`);
  // The core inlines the web library's scroll-to-top, whose zoom no motif names
  // (C31). The site replaces that transition, so the rule reads the one that
  // applies: the control may travel on its own press and on nothing else.
  assert.equal(settledTransition(core, '.scroll-to-top'), 'transform var(--motion-feedback) var(--ease-standard)', 'the site replaces the library zoom');
  const HERO_PLANES = '.orbit-atmosphere, .orbit-field, .orbit-focal, .orbit-tilt, .quasar .accretion';
  const travelling = [];
  for (const name of ['site', ...STYLE_SHEETS.map((sheet) => sheet.name).filter((name) => !COMPONENT_SHEETS.includes(name))]) {
    const css = builtSheet(name);
    for (const [, selector, property] of css.matchAll(/([^{}]+)\{[^{}]*transition:[^;{}]*?\b(scale|translate)\b/g)) {
      const at = selector.trim().replace(/\s+/g, ' ');
      if (name === 'site' && at === '.scroll-to-top') continue;
      if (property === 'scale') assert([PRESSABLE, '.palette-option'].includes(at), `${name}: ${at} transitions scale`);
      else assert([PRESSABLE, '[data-reveal]', '.design-toast', '.palette', HERO_PLANES, '.lab-sky i', '.lab-dock button svg'].includes(at), `${name}: ${at} transitions translate`);
      travelling.push(`${at} ${property}`);
    }
  }
  assert.deepEqual(
    travelling.sort(),
    ['.design-toast translate', '.palette translate', '.palette-option scale', `${PRESSABLE} scale`, '[data-reveal] translate', `${HERO_PLANES} translate`, '.lab-sky i translate', '.lab-dock button svg translate'].sort(),
  );
});

test('rule arrival: rules resolve on a view timeline in Full only, visible by default everywhere else (P13)', () => {
  const core = builtSheet('site');
  assert.match(core, /@keyframes rule-arrive\s*\{\s*from\s*\{\s*opacity: 0;\s*transform: translateY\(16px\);\s*\}\s*\}/);
  // Gated on support and on screen, so print and engines without view timelines show every rule.
  assert.match(core, /@supports \(animation-timeline: view\(\)\)\s*\{\s*@media screen\s*\{\s*\.rule:not\(\[data-reveal\]\)\s*\{\s*animation: rule-arrive linear both;\s*animation-timing-function: var\(--ease-emphasis\);\s*animation-timeline: view\(\);\s*animation-range: entry 0% entry 40%;/);
  // Reduced and Static drop it with every other animation: the blankets name animation: none !important.
  assert.match(core, /html\[data-motion='static'\] \*[^{]*\{\s*animation: none !important;/);
  assert.match(core, /html\[data-motion='reduced'\] \*[^{]*\{\s*animation: none !important;/);
});

test('profileShift: the site changes profile through the web-ui module and keeps no copy of its own', () => {
  const core = builtSheet('site');
  assert.doesNotMatch(core, /profile-shift|profile-reveal/);
  const shared = readFileSync(new URL('../client/shared.js', import.meta.url), 'utf8');
  assert.match(shared, /import\('\/libraries\/web-ui\/runtime\/src\/profile-shift\.mjs'\)/);
  assert.match(shared, /\(\) => \(commit\) => commit\(\)/, 'a module that cannot load does not hold the choice back');
  assert.match(shared, /if \(mine !== turn\) return;/, 'the last of two quick choices wins');
  assert.match(shared, /shiftProfile\(commit, \{ from, motion: motion\.effective \}\)/);
  assert.doesNotMatch(shared, /startViewTransition/);
  // The listeners run inside the update.
  assert.match(shared, /const commit = \(\) => \{[\s\S]*?rootEl\.dataset\.cosmosTheme = name;[\s\S]*?themeListeners\.forEach[\s\S]*?\};/);
  // Under Reduced and System with the reader's preference, routes still resolve within feedback.
  assert.match(core, /html\[data-motion='reduced'\]::view-transition-old\(root\)\s*\{\s*animation: route-resolve-out var\(--motion-feedback\)/);
  const site = readFileSync(new URL('../client/site.js', import.meta.url), 'utf8');
  assert.match(site, /theme\.set\(themeSelect\.value, themeSelect\.parentElement\)/);
  assert.match(site, /theme\.set\(pill\.dataset\.setTheme, pill\)/);
});
