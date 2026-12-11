import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generatedOutputs } from './build.js';
import { authority } from '../src/site/authority.js';
import product, { allRoutes, products, productRouteUrl } from '../src/site/product.js';

const outputs = generatedOutputs();
const pages = allRoutes.map((route) => [route.path ? `${route.path}/index.html` : 'index.html', outputs.get(route.path ? `${route.path}/index.html` : 'index.html'), route]);
const links = (html) =>
  [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])),
  );
const canonicalOf = (html) => links(html).find((link) => link.rel === 'canonical')?.href;
const meta = (html, name) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`))?.[1];
const graphOf = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];

test('every document shell renders one shared scroll-to-top control', () => {
  for (const [file, html] of pages) {
    assert.equal((html.match(/<button[^>]*data-scroll-to-top[^>]*>/g) ?? []).length, 1, file);
    const button = html.match(/<button[^>]*data-scroll-to-top[^>]*>[\s\S]*?<\/button>/)?.[0];
    assert(button?.includes('type="button"'), file);
    assert(button.includes(' hidden '), file);
    assert(button.includes('scroll-to-top--end'), file);
    assert(button.includes('aria-label="Back to top"'), file);
    assert(button.includes('aria-hidden="true" focusable="false"'), file);
    assert.doesNotMatch(button, /\son\w+=|\sstyle=/, file);
    assert(!html.includes('id="back-to-top"'), file);
  }
  const client = readFileSync(new URL('../dist/assets/site.js', import.meta.url), 'utf8');
  // The control is rendered hidden, so its wiring loads on the first scroll rather than with the core.
  assert.match(client, /import\('\/libraries\/web-ui\/runtime\/src\/scroll-to-top\.mjs'\)/);
  assert.match(client, /initScrollToTop\(document\.querySelector\('\[data-scroll-to-top\]'\)/);
  assert.match(client, /if \(scrollY > 0\) scrollToTop\(\);\s*else addEventListener\('scroll', scrollToTop, \{ once: true, passive: true \}\);/);
  assert.doesNotMatch(client, /^import [^;]*scroll-to-top/m);
  const runtime = readFileSync(new URL('../dist/libraries/web-ui/runtime/src/scroll-to-top.mjs', import.meta.url), 'utf8');
  assert.equal(runtime, readFileSync(new URL('../../web-ui/src/scroll-to-top.mjs', import.meta.url), 'utf8'));
  const css = readFileSync(new URL('../dist/styles/site.css', import.meta.url), 'utf8');
  assert.match(css, /\.scroll-to-top\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*90;/s);
});

 test('every route has unique canonical metadata and preview fields', () => {
  const titles = new Set();
  const descriptions = new Set();
  const canonicals = new Set();
  for (const [file, html, route] of pages) {
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = meta(html, 'description');
    assert(title && description, file);
    assert(!titles.has(title), `${file}: repeated title`);
    assert(!descriptions.has(description), `${file}: repeated description`);
    titles.add(title);
    descriptions.add(description);
    assert.equal(canonicalOf(html), productRouteUrl(route), file);
    assert(!canonicals.has(canonicalOf(html)), `${file}: repeated canonical`);
    canonicals.add(canonicalOf(html));
    assert.equal(meta(html, 'og:url'), canonicalOf(html), file);
    assert.equal(meta(html, 'og:description'), description, file);
    assert.equal(meta(html, 'twitter:description'), description, file);
    assert.equal(meta(html, 'og:image'), meta(html, 'twitter:image'), file);
    assert(meta(html, 'og:image:alt') && meta(html, 'twitter:image:alt'), file);
  }
});

test('current publication uses the SIMT Design origin and assets', () => {
  assert.equal(authority.origin, 'https://design.simt.app');
  const html = outputs.get('index.html');
  assert.match(html, /<span>SIMT <b>Design<\/b><\/span>/);
  assert.match(html, />SIMT \/ Design<\/a>/);
  assert.match(html, /<title>SIMT Design Cosmos 2\.5\.0 \| Cross-platform UI specification<\/title>/);
  assert.match(html, /SPECIFICATION Cosmos 2\.5\.0/);
  assert.match(html, /<option value="\/" selected>Cosmos 2\.5\.0 \(latest\)<\/option>/);
  assert.equal(meta(html, 'description'), 'SIMT Design Cosmos 2.5.0: a shared foundation and four production design specifications for public websites, social web apps, native mobile instruments and simplified watches.');
  assert(html.includes('href="/styles/site.css"'));
  assert(html.includes('src="/assets/site.js"'));
  assert.equal(meta(html, 'og:image'), `${authority.origin}/images/simt-design-system.png`);
  assert.equal(meta(html, 'twitter:image'), `${authority.origin}/images/simt-design-system.png`);
  assert(!html.includes('https://cosmos.simt.app'));
  assert(!html.includes('SIMT|Cosmos'));
  assert(!html.includes('SIMT/Cosmos'));
  assert(!html.includes('USING COSMOS'));
  assert(!html.includes('THE COSMOS GRAMMAR'));
  assert(!html.includes('LIVE COSMOS RECORD'));
  const catalog = JSON.parse(outputs.get('.well-known/ard.json'));
  assert.equal(catalog.products[0].identifier, 'urn:simt:product:design');
  assert.equal(catalog.products[0].displayName, 'SIMT Design');
  assert.equal(catalog.products[0].version, product.version);
  assert.equal(catalog.products[0].majorVersion, 2);
  assert.equal(catalog.products[0].versionName, 'Cosmos');
  assert.equal(catalog.products[0].updatedAt, `${product.updated}T00:00:00Z`);
  assert(catalog.entries.every((entry) => entry.identifier.startsWith('urn:air:design.simt.app:')));
  assert(catalog.entries.every((entry) => entry.version === product.version));
  assert(catalog.entries.every((entry) => entry.majorVersion === 2));
  assert(catalog.entries.every((entry) => entry.versionName === 'Cosmos'));
  assert(catalog.entries.every((entry) => entry.updatedAt === `${product.updated}T00:00:00Z`));
});

test('major version names stay consistent across pages, documents and release surfaces', () => {
  for (const p of products) {
    const prefix = p.basePath ? `${p.basePath.slice(1)}/` : '';
    const versionTitle = `${p.versionName} ${p.version}`;
    for (const route of p.routes) {
      const file = route.path ? `${route.path}/index.html` : 'index.html';
      const html = outputs.get(file);
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
      assert(title?.includes(p.versionName), `${file}: title name`);
      assert(title?.includes(p.version), `${file}: title version`);
      assert(html.includes(`SPECIFICATION ${versionTitle}`), `${file}: header`);
      assert(html.includes(`>${versionTitle}${p.version === product.version ? ' (latest)' : ''}</option>`), `${file}: selector`);
      assert(html.includes(`Specification ${versionTitle} · ${p.updated}`), `${file}: footer`);
      const system = graphOf(html).find((node) => node['@type'] === 'CreativeWork');
      assert.equal(system.name, `SIMT Design ${p.versionName}`, file);
      assert.equal(system.alternateName, p.versionName, file);
      assert.equal(system.version, p.version, file);
    }
    assert.equal(
      meta(outputs.get(prefix ? `${prefix}index.html` : 'index.html'), 'description'),
      `SIMT Design ${versionTitle}: a shared foundation and four production design specifications for public websites, social web apps, native mobile instruments and simplified watches.${p.isLatest ? '' : ' Versioned permalink.'}`,
    );
    const manifest = JSON.parse(outputs.get(`${prefix}manifest.json`));
    const specification = JSON.parse(outputs.get(`${prefix}specification.json`));
    const rules = JSON.parse(outputs.get(`${prefix}rules.json`));
    const tokens = JSON.parse(outputs.get(`${prefix}tokens.json`));
    for (const document of [manifest, specification, rules]) {
      assert.equal(document.version, p.version);
      assert.equal(document.majorVersion, p.majorVersion);
      assert.equal(document.versionName, p.versionName);
    }
    assert.equal(manifest.name, `SIMT Design ${p.versionName}`);
    assert.equal(tokens.$extensions['app.simt.cosmos'].versionName, p.versionName);
    assert.equal(tokens.$extensions['app.simt.cosmos'].majorVersion, p.majorVersion);
    for (const page of p.spec.pages.filter((entry) => entry.slug !== 'common')) {
      const partRules = JSON.parse(outputs.get(`${prefix}${page.slug}/rules.json`));
      const partTokens = JSON.parse(outputs.get(`${prefix}${page.slug}/tokens.json`));
      assert.equal(partRules.versionName, p.versionName);
      assert.equal(partRules.majorVersion, p.majorVersion);
      assert.equal(partTokens.$extensions['app.simt.cosmos'].document.versionName, p.versionName);
      assert.equal(partTokens.$extensions['app.simt.cosmos'].document.majorVersion, p.majorVersion);
    }
    const template = JSON.parse(outputs.get(`${prefix}release-template.json`));
    assert.equal(template.specificationVersionName, p.versionName);
    assert.equal(template.specificationMajorVersion, p.majorVersion);
    const skill = outputs.get(`${prefix}simt-design-skill.md`);
    assert(skill.includes(`versionName: ${p.versionName}`));
    assert(skill.includes(`majorVersion: ${p.majorVersion}`));
    assert(skill.includes(`# SIMT Design ${versionTitle}`));
    assert(outputs.get(`${prefix}specification.md`).includes(`# SIMT Design ${versionTitle}`));
    const changelog = outputs.get(`${prefix}changelog.md`);
    for (const entry of p.releases) assert(changelog.includes(`## ${entry.versionName} ${entry.version}`));
  }
  const feed = outputs.get('releases.xml');
  for (const entry of product.releases) {
    assert(feed.includes(`<title>SIMT Design ${entry.versionName} ${entry.version}</title>`));
  }
});

test('sitemap lists exactly canonical HTML routes', () => {
  const listed = [...outputs.get('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(listed.sort(), pages.map(([, html]) => canonicalOf(html)).sort());
});

test('structured data resolves locally and names standalone authority', () => {
  for (const [file, html] of pages) {
    const graph = graphOf(html);
    const defined = new Set(graph.map((node) => node['@id']).filter(Boolean));
    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node['@id']) assert(defined.has(node['@id']), `${file}: unresolved ${node['@id']}`);
      for (const value of Object.values(node)) walk(value);
    };
    walk(graph);
    const article = graph.find((node) => node['@type'] === 'TechArticle');
    if (article) assert.equal(article.publisher.url, `${authority.origin}/`, file);
  }
});

test('Markdown alternates transcribe their own routes with canonical headers', () => {
  const headerBlocks = outputs.get('_headers').split(/\n\n/);
  for (const [file, html, route] of pages) {
    const alternates = links(html).filter((link) => link.rel === 'alternate' && link.type === 'text/markdown');
    assert.deepEqual(alternates.map((link) => link.href), route.markdown ? [`${authority.origin}/${route.markdown}`] : [], file);
    if (!route.markdown) continue;
    assert(outputs.has(route.markdown), route.markdown);
    assert(headerBlocks.some((block) => block.startsWith(`/${route.markdown}\n`) && block.includes(`Link: <${canonicalOf(html)}>; rel="canonical"`)), route.markdown);
  }
});

test('404 is a true unindexable error page', () => {
  const html = outputs.get('404.html');
  assert.match(html, /content="noindex, nofollow"/);
  assert.equal(canonicalOf(html), undefined);
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
});

test('all discovery references use the canonical origin', () => {
  for (const path of ['robots.txt', 'sitemap.xml', 'releases.xml', 'llms.txt', 'llms-full.txt', '.well-known/ard.json']) {
    const value = outputs.get(path);
    assert(value.includes(authority.origin), path);
    assert(!value.includes('https://simt.space/cosmos/design'), path);
  }
});

test('releases feed and asset headers contain no placeholder text or duplicate rules', () => {
  const releases = outputs.get('releases.xml');
  assert(!releases.includes('>undefined<'), 'releases.xml must not emit undefined summaries');
  assert(!releases.includes('>null<'), 'releases.xml must not emit null summaries');
  const headerPaths = outputs
    .get('_headers')
    .split(/\n\n+/)
    .map((block) => block.split('\n')[0].trim())
    .filter((line) => line && !line.startsWith('#'));
  assert.equal(new Set(headerPaths).size, headerPaths.length, '_headers must not contain duplicate path rules');
});
