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
  assert.equal(common.match(/aria-label="Rule C\d\d"/g).length, common.match(/<li class="rule" id="c\d\d"/g).length);
});
