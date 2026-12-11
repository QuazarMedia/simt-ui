import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import product from '../src/site/product.js';

// The specification pages as a reader meets them: the reference tables, the rule
// anatomy and the addresses a citation resolves to (review 0002).
const outputs = generatedOutputs();
const page = (path) => outputs.get(path);
const css = (name) => readFileSync(new URL(`../styles/site/${name}.less`, import.meta.url), 'utf8');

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
  assert.doesNotMatch(words, /id="c25"[^>]*data-change/, 'a moved rule is not a changed rule');
  assert.match(common, /<nav class="local-nav"[\s\S]*?<a href="#words"><span>06<\/span>Words &amp; pictures<\/a>/);
  assert.match(common, /<ol class="summary-spine"[\s\S]*?<a href="#words">[\s\S]*?3 rules<\/small>/);
  assert.match(common, /"name":"Words & pictures","url":"https:\/\/design\.simt\.app\/common#words"/);
  assert.match(outputs.get('common.md'), /## Words & pictures\n\nSection: https:\/\/design\.simt\.app\/common#words/);
});
