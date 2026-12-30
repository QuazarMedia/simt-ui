import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import product from '../src/site/product.js';
import { prose, sectionCount } from '../src/site/render.js';

// The specification pages as a reader meets them: the reference tables, the rule
// anatomy and the addresses a citation resolves to (review 0002).
const outputs = generatedOutputs();
const page = (path) => outputs.get(path);
const css = (name) => readFileSync(new URL(`../styles/site/${name}.less`, import.meta.url), 'utf8');
const client = (name) => readFileSync(new URL(`../client/${name}.js`, import.meta.url), 'utf8');
// A rule's prose, without its "What changed" diff: the diff shows words as they
// changed, in fragments an ID can be split across, so it stays plain text.
const ruleProse = (html) =>
  [...html.matchAll(/<div class="rule-body">[\s\S]*?<\/li>/g)].map(([body]) => body.replace(/<details class="rule-diff">[\s\S]*?<\/details>/, '')).join('');

test('the theme adapters are one table, a profile per column and a role per row', () => {
  const common = page('common/index.html');
  const section = common.slice(common.indexOf('id="theme-adapters"'), common.indexOf('</section>', common.indexOf('id="theme-adapters"')));
  assert.equal(section.match(/<table>/g).length, 1, 'one table compares every profile');
  const profiles = Object.keys(product.spec.tokens.themeProfiles);
  const head = section.match(/<thead>(.*?)<\/thead>/)[1];
  assert.equal(head.match(/<th scope="col">/g).length, profiles.length + 1, 'a column per profile after the role');
  assert.match(head, /<th scope="col">Deep Space<\/th>/, 'the signature is part of the comparison');
  // watch ambient publishes no surface roles: an absent role reads as a dash, not a blank
  assert.match(section, /<th scope="row">action<\/th>(<td[^>]*>[^<]*<\/td>){3}<td>—<\/td>/);
});

test('a swatch is drawn by the cell that names the value, not by an element of its own', () => {
  for (const path of ['common/index.html', 'v/2.4.0/common/index.html']) {
    const html = page(path);
    assert.doesNotMatch(html, /<i (class="gradient-swatch" )?style="--swatch/, `${path}: no element exists only to hold a swatch`);
    for (const [, value, text] of html.matchAll(/<t[dh][^>]* style="--swatch:(#[0-9A-F]{6})">([^<]*)</gi))
      assert.equal(text, value, `${path}: a swatch cell names the colour it draws`);
  }
  assert.ok(page('common/index.html').match(/<td style="--swatch:#/g).length > 60);
  assert.match(page('common/index.html'), /<th scope="row" class="gradient" style="--swatch:var\(--gradient-field\)">/);
  const spec = css('spec');
  assert.match(spec, /\.table-scroll \[style\]::before \{[^}]*background: var\(--swatch\);[^}]*forced-color-adjust: none;/s);
  assert.match(spec, /\.table-scroll \.gradient::before \{[^}]*display: block;/s);
});

test('a rule names its level once, as a keyword its data-level colours', () => {
  const common = page('common/index.html');
  assert.doesNotMatch(common, /class="level-(must|should)">(MUST|SHOULD)<\/span><\/div>/);
  for (const [, level, keyword] of common.matchAll(/data-level="(must|should)"[^>]*><div class="rule-marker"><a [^>]*aria-label="Rule [A-Z]\d\d">[A-Z]\d\d<\/a><b>(\w+)<\/b>/g))
    assert.equal(keyword, level.toUpperCase());
  assert.equal(common.match(/aria-label="Rule C\d\d"/g).length, common.match(/<li class="(rule|tombstone)" id="c\d\d"/g).length);
});

test('a retired rule keeps its address as a tombstone after the rule that absorbed it (R01)', () => {
  const { retired } = product.spec.release;
  const parts = { C: 'common', P: 'web-page', A: 'web-app', M: 'mobile-app', W: 'watch-app' };
  for (const [id, { into, title, retiredIn }] of Object.entries(retired)) {
    const html = page(`${parts[id[0]]}/index.html`);
    const stone = html.match(new RegExp(`<li class="tombstone" id="${id.toLowerCase()}"[\\s\\S]*?</li>`))?.[0];
    assert(stone, `${id} has a tombstone`);
    assert.match(stone, /data-change="retired"/, id);
    assert.match(stone, new RegExp(`<b>RETIRED</b>[\\s\\S]*<h3>${title.replace(/[&]/g, '&amp;')}</h3><p>Retired in ${retiredIn} into <a href="#${into.toLowerCase()}">${into}</a>\\.`), id);
    // It follows its successor directly, so the reader meets the rule first.
    const successorEnd = html.indexOf('</li>', html.indexOf(`<li class="rule" id="${into.toLowerCase()}"`));
    assert.equal(html.indexOf(`<li class="tombstone" id="${id.toLowerCase()}"`), successorEnd + 5, `${id} follows ${into}`);
    assert.doesNotMatch(html, new RegExp(`<li class="rule" id="${id.toLowerCase()}"`), `${id} is no longer a rule`);
    assert.match(outputs.get(`${parts[id[0]]}.md`), new RegExp(`### ${id} — .* \\[RETIRED\\]\\n\\nRetired in ${retiredIn} into ${into}\\.`));
    const entry = JSON.parse(outputs.get('search.json')).entries.find((candidate) => candidate.id === id);
    assert.deepEqual([entry.level, entry.change, entry.url], ['retired', 'retired', `/${parts[id[0]]}#${id.toLowerCase()}`]);
  }
  // The archived release still publishes C28 as the rule it was.
  assert.match(page('v/2.4.0/common/index.html'), /<li class="rule" id="c28" data-level="must"/);
  // The filter treats a tombstone as an address, not a rule to count or step.
  const tools = readFileSync(new URL('../client/spec-tools.js', import.meta.url), 'utf8');
  assert.match(tools, /querySelectorAll\('\.tombstone'\)/);
  assert.match(tools, /empty\.hidden = shown \+ stones !== 0;/);
  assert.match(css('spec'), /\.tombstone \.rule-body \{[^}]*border-inline-start: 1px dashed var\(--boundary\);/s);
});

test('Words & pictures is a section a reader can reach from every map of the part (R02)', () => {
  const common = page('common/index.html');
  const order = [...common.matchAll(/<section class="spec-section" id="([\w-]+)"/g)].map(([, id]) => id);
  assert.equal(order[order.indexOf('typography') + 1], 'words');
  const words = common.slice(common.indexOf('id="words"'), common.indexOf('</section>', common.indexOf('id="words"')));
  assert.deepEqual([...words.matchAll(/<li class="rule" id="(c\d\d)"/g)].map(([, id]) => id), ['c33', 'c25', 'c35']);
  assert.match(words, /id="c33" data-level="must" data-change="new"/);
  assert.match(words, /id="c25" data-level="must" data-change="revised"/);
  assert.match(common, /<nav class="local-nav"[\s\S]*?<a href="#words"><span>06<\/span>Words &amp; pictures<\/a>/);
  assert.match(common, /<ol class="summary-spine"[\s\S]*?<a href="#words">[\s\S]*?3 rules<\/small>/);
  assert.match(common, /"name":"Words & pictures","url":"https:\/\/design\.simt\.app\/common#words"/);
  assert.match(outputs.get('common.md'), /## Words & pictures\n\nSection: https:\/\/design\.simt\.app\/common#words/);
});

test('a rule ID in prose links to its rule, and a backticked span is code (E02)', () => {
  const cite = (id) => ({ C05: '#c05', C11: '/common#c11' })[id] ?? null;
  assert.equal(prose('Sky drift (C11) and C05.', cite), 'Sky drift (<a href="/common#c11">C11</a>) and <a href="#c05">C05</a>.');
  assert.equal(prose('`C05` beside C05', cite), '<code>C05</code> beside <a href="#c05">C05</a>', 'an ID in code stays code');
  assert.equal(prose('P95 < 200ms, `a<b`', cite), 'P95 &lt; 200ms, <code>a&lt;b</code>', 'an ID no rule holds stays text');
  const common = page('common/index.html');
  const c27 = common.slice(common.indexOf('id="c27"'), common.indexOf('</li>', common.indexOf('id="c27"')));
  assert.match(c27, /sky drift \(<a href="#c11">C11<\/a>\)/);
  assert.match(c27, /ambient budget \(<a href="#c40">C40<\/a>\)/);
  assert.match(c27, /<code>rotate<\/code> or <code>transform<\/code>/);
  // A citation of a rule in another part goes to that part, in the same release.
  assert.match(ruleProse(page('web-app/index.html')), /<a href="\/common#c15">C15<\/a>/);
  assert.match(ruleProse(page('web-app/index.html')), /<a href="#a09">A09<\/a>/);
  assert.match(ruleProse(page('v/2.4.0/web-page/index.html')), /<a href="\/v\/2\.4\.0\/common#c21">C21<\/a>/);
  for (const [path, html] of outputs)
    if (/(^|\/)(common|web-page|web-app|mobile-app|watch-app)\/index\.html$/.test(path)) {
      const body = ruleProse(html);
      assert(!body.includes('`'), `${path}: a backtick in rendered rule prose`);
      const bare = body.replace(/<a [^>]*>[^<]*<\/a>|<code>[^<]*<\/code>|<[^>]+>/g, ' ').match(/\b[CPAMW]\d\d\b/g) ?? [];
      assert.deepEqual(bare, [], `${path}: a rule ID in prose that is not a link`);
    }
});

test('the citation peek is a tooltip that keyboard, pointer and Escape all reach (E02)', () => {
  const peek = client('rule-peek');
  assert.match(client('spec-tools'), /^import \{ peek \} from '\.\/rule-peek\.js';$/m);
  assert.match(peek, /setAttribute\('role', 'tooltip'\)/);
  assert.match(peek, /addEventListener\('focusin'/);
  assert.match(peek, /event\.key === 'Escape'/);
  assert.match(peek, /setAttribute\('aria-describedby', box\.id\)/);
  assert.match(peek, /event\.pointerType !== 'touch'/, 'a tap follows the link');
  assert.match(peek, /box\.addEventListener\('pointerenter'/, 'the pointer can move onto the peek (WCAG 1.4.13)');
  assert.doesNotMatch(peek, /innerHTML/, 'the peek copies text, never markup');
  assert.match(css('citations'), /\.rule-peek \{[\s\S]*?position: fixed;[\s\S]*?&\[hidden\] \{\s*display: none;/);
});

test('a section heading says what it asks, and the acceptance panel is drawn as a check (E03)', () => {
  const level = (...levels) => levels.map((name) => ({ level: name }));
  assert.equal(sectionCount(level('must', 'must')), '2 rules: all must');
  assert.equal(sectionCount(level('must', 'should', 'must')), '3 rules: 2 must, 1 should');
  assert.equal(sectionCount(level('should')), '1 rule: should');
  assert.equal(sectionCount([]), '');
  const common = page('common/index.html');
  assert.match(common, /id="palette-title">Color with a job<\/h2><p>[^<]*<\/p><p class="section-count">5 rules: all must<\/p>/);
  const spec = css('spec');
  assert.match(spec, /\.spec-section \.section-heading::before \{[\s\S]*?background-color: var\(--line\);\s*background-image: var\(--gradient-horizon\);/);
  assert.match(spec, /\.spec-section \.section-number \{\s*min-inline-size: 64px;/, 'the numeral column is the rule marker column');
  assert.match(spec, /\.acceptance \{[\s\S]*?border-inline-start: 3px solid var\(--success\);[\s\S]*?background: var\(--hull\);/);
  assert.match(spec, /\.acceptance > span::before \{[\s\S]*?border-width: 0 0 2px 2px;\s*transform: rotate\(-45deg\);/);
  // The success edge is the panel's boundary, so it clears 3:1 against the page
  // and the surface in every profile a page can take (C05).
  const { contrastRatio } = product.spec.contrast;
  for (const [name, profile] of Object.entries(product.spec.tokens.themeProfiles))
    if (profile.success)
      for (const surface of ['background', 'surface']) assert(contrastRatio(profile.success, profile[surface]) >= 3, `${name} success on ${surface}`);
  assert.match(css('modes'), /\.spec-section \.section-heading::before \{\s*forced-color-adjust: none;\s*background: CanvasText;/);
  assert.match(css('chrome'), /\.design-header \{[\s\S]*?box-shadow: var\(--shadow-float\);/);
  // 320 px at 200% text: nothing in the strip, the filter or a rule sets a
  // minimum wider than the screen.
  assert.doesNotMatch(css('tools'), /\.change-summary \{[^}]*white-space: nowrap/);
  assert.match(css('tools'), /\.spec-search \{\s*flex: 1;\s*min-inline-size: 0;/);
  assert.match(spec, /\.rule-body \{\s*overflow-wrap: break-word;/);
});

test('each edition is published with the fonts it names (C07)', () => {
  const published = (prefix) => ({
    families: Object.values(JSON.parse(outputs.get(`${prefix}tokens.json`)).font).map((token) => token.$value[0]),
    rules: outputs.get(`${prefix}common.md`),
  });
  const before = published('v/2.4.0/');
  assert.deepEqual(before.families, ['Space Grotesk', 'Source Sans 3', 'El Messiri']);
  for (const family of before.families) assert(before.rules.includes(family), `2.4.0 still names ${family}`);
  assert.doesNotMatch(before.rules, /Simt (Display|Text)/);
  const current = published('');
  assert.deepEqual(current.families, ['Simt Display', 'Simt Text', 'Simt Text']);
  assert.match(current.rules, /Use Simt Display from about 24px up/);
  assert.doesNotMatch(current.rules, /Space Grotesk|Source Sans|El Messiri/);
});
