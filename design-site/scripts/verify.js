import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build, generatedOutputs } from './build.js';
import { authority, canonicalUrl } from '../src/site/authority.js';
import product, { allRoutes, budgetOf, latest, products, productResourceUrl, productRouteUrl } from '../src/site/product.js';
import { publishedLibraries, webLibraries } from '../src/design/library-previews.js';
import { SITE_FACES, siteFaceFile } from '../src/site/font-families.js';
import { CORE_SHEET, STYLE_SHEETS, sheetPath, sheetsFor } from '../src/site/stylesheets.js';
import { previousRelease } from '../src/site/rule-changes.js';
import { alivenessViolations, cssRules } from './aliveness.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');
const bytes = (value) => Buffer.byteLength(value);
const routeOutput = (route) => (route.path ? `${route.path}/index.html` : 'index.html');
const resourceOutput = (resource) => resource.path;

function checkRoutes(outputs) {
  const routes = allRoutes;
  assert.equal(new Set(routes.map((route) => route.path)).size, routes.length, 'route paths must be unique');
  for (const route of routes) {
    const path = routeOutput(route);
    assert(outputs.has(path), `missing route output ${path}`);
    const html = outputs.get(path);
    const canonical = productRouteUrl(route);
    assert(html.includes(`<link rel="canonical" href="${canonical}">`), `${path}: wrong canonical`);
    assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, `${path}: exactly one H1`);
    assert.match(html, /<main\b[\s\S]*?<\/main>/, `${path}: static main content`);
    assert(!/<canvas\b|fonts\.(?:googleapis|gstatic)\.com/.test(html), `${path}: must render without remote or client drawing`);
    assert(html.includes('data-version-select'), `${path}: missing version switcher`);
    assert(bytes(html) <= budgetOf('htmlBytesPerRoute'), `${path}: HTML budget`);
  }
  assert.equal(new Set(routes.map(productRouteUrl)).size, routes.length, 'canonical routes must be unique');
  assert.equal(productRouteUrl(product.routes[0]), authority.origin, 'overview must be the canonical origin');
  assert.equal(authority.origin, 'https://design.simt.app');
  for (const route of routes) {
    const html = outputs.get(routeOutput(route));
    assert(html.includes('class="design-header"'), `${route.path || '/'}: Design header`);
    assert(html.includes('<span>SIMT <b>Design</b></span>'), `${route.path || '/'}: header brand`);
    assert(html.includes('class="design-footer"'), `${route.path || '/'}: Design footer`);
    assert(html.includes('>SIMT / Design</a>'), `${route.path || '/'}: footer brand`);
    assert(html.includes('data-design-toast'), `${route.path || '/'}: Design toast hook`);
    assert(html.includes('src="/assets/site.js"'), `${route.path || '/'}: site client`);
  }
}

function checkLibraries(outputs) {
  const overview = outputs.get('libraries/index.html');
  assert(overview, 'missing library overview');
  assert.equal((overview.match(/<h1[ >]/g) ?? []).length, 1, 'library overview: exactly one H1');
  for (const library of publishedLibraries) {
    assert(overview.includes(`href="${library.url}"`), `library overview: missing ${library.id}`);
    const page = outputs.get(`${library.route}/index.html`);
    assert(page, `missing library page ${library.route}`);
    assert(page.includes(library.metadata.name), `${library.route}: package name`);
    assert(page.includes(`v${library.metadata.version}`), `${library.route}: package version`);
    assert(page.includes('data-preview-library') || page.includes('library-preview') || page.includes('native-previews'), `${library.route}: preview surface`);
    for (const component of library.manifest.components) {
      assert(page.includes(`id="component-${component.id}"`), `${library.route}: missing ${component.id} catalog entry`);
    }
    for (const file of library.files) {
      const sourcePath = library.kind === 'web' ? `runtime/src/${file}` : `source/src/${file}`;
      assert(page.includes(`${library.route}/${sourcePath}`), `${library.route}: missing source link ${file}`);
    }
    if (library.kind === 'native') {
      assert(page.includes('id="native-previews"'), `${library.route}: native preview section`);
      assert(!page.includes('<iframe'), `${library.route}: native catalog must not imply browser execution`);
      for (const capture of library.captures) {
        assert(page.includes(`${library.route}/captures/${capture.capture}`), `${library.route}: missing ${capture.capture}`);
      }
      continue;
    }
    assert(page.includes(`src="${library.previewUrl}"`), `${library.route}: isolated preview`);
    const preview = outputs.get(`${library.previewPath}/index.html`);
    assert(preview, `missing preview document ${library.previewPath}`);
    assert(preview.includes('noindex, nofollow'), `${library.previewPath}: preview must not be indexed`);
    assert(!preview.includes('rel="canonical"'), `${library.previewPath}: preview must not claim a canonical page`);
    assert.equal((preview.match(/<h1[ >]/g) ?? []).length, 1, `${library.previewPath}: exactly one H1`);
    assert(preview.includes('src="/assets/library-preview.js"'), `${library.previewPath}: generic client`);
    assert(preview.includes(library.stylesheet), `${library.previewPath}: package stylesheet`);
    assert(!/<(?:script|link)[^>]+(?:src|href)="https?:\/\//.test(preview), `${library.previewPath}: no remote assets`);
    const config = JSON.parse(preview.match(/<script type="application\/json" data-preview-config>([\s\S]*?)<\/script>/)[1]);
    assert.equal(config.runtimeUrl, library.runtimeUrl, `${library.previewPath}: runtime entry`);
    assert.deepEqual(config.features, library.manifest.features, `${library.previewPath}: feature contract`);
    for (const component of library.manifest.components) {
      assert(preview.includes(`data-preview-component="${component.id}"`), `${library.previewPath}: missing ${component.id}`);
    }
  }
}

function checkLibraryAssets() {
  const previewJs = gzipSync(readFileSync(join(root, 'dist/assets/library-preview.js'))).length;
  const previewCss = gzipSync(readFileSync(join(root, 'dist/styles/library-preview.css'))).length;
  assert(previewJs <= budgetOf('libraryPreviewJsGzipBytes'), `Library preview JS gzip budget: ${previewJs}`);
  assert(previewCss <= budgetOf('libraryPreviewCssGzipBytes'), `Library preview CSS gzip budget: ${previewCss}`);
  for (const library of webLibraries) {
    let runtimeBytes = 0;
    for (const file of library.files) {
      const path = join(root, 'dist', library.route, 'runtime', 'src', file);
      assert.equal(readFileSync(path, 'utf8'), readFileSync(join(library.packageRoot, 'src', file), 'utf8'), `runtime source drift: ${path}`);
      runtimeBytes += statSync(path).size;
    }
    assert(runtimeBytes <= budgetOf('libraryRuntimeBytes'), `${library.id}: runtime byte budget: ${runtimeBytes}`);
    assert.equal(
      readFileSync(join(root, 'dist', library.route, 'package.json'), 'utf8'),
      readFileSync(join(library.packageRoot, 'package.json'), 'utf8'),
      `${library.id}: package metadata drift`,
    );
    assert.equal(
      readFileSync(join(root, 'dist', library.route, 'preview.manifest.js'), 'utf8'),
      readFileSync(join(library.packageRoot, library.manifestFile), 'utf8'),
      `${library.id}: preview manifest drift`,
    );
  }
  for (const library of publishedLibraries.filter((entry) => entry.kind === 'native')) {
    let assetBytes = 0;
    for (const [file, source] of library.sources) {
      const path = join(root, 'dist', library.route, 'source', 'src', file);
      assert.equal(readFileSync(path, 'utf8'), source, `native source drift: ${path}`);
      assetBytes += statSync(path).size;
    }
    for (const surface of library.apiSurfaces) {
      const path = join(root, 'dist', library.route, 'api', surface.path);
      assert.equal(readFileSync(path, 'utf8'), surface.source, `native ABI drift: ${path}`);
      assetBytes += statSync(path).size;
    }
    for (const capture of library.captures) {
      const path = join(root, 'dist', library.route, 'captures', capture.capture);
      assert(
        readFileSync(path).equals(readFileSync(join(library.packageRoot, 'previews', capture.capture))),
        `native capture drift: ${path}`,
      );
      assetBytes += statSync(path).size;
    }
    for (const source of library.captureSources) {
      const path = join(root, 'dist', library.route, 'capture-source', source.path);
      assert.equal(readFileSync(path, 'utf8'), source.contents, `capture source drift: ${path}`);
      assetBytes += statSync(path).size;
    }
    assert(assetBytes <= budgetOf('libraryNativeAssetsBytes'), `${library.id}: native asset byte budget: ${assetBytes}`);
    assert.equal(
      readFileSync(join(root, 'dist', library.route, 'preview.manifest.js'), 'utf8'),
      readFileSync(join(library.packageRoot, library.manifestFile), 'utf8'),
      `${library.id}: preview manifest drift`,
    );
  }
}

function checkResources(outputs) {
  for (const p of products) {
    const { pages, release } = p.spec;
    const prefix = p.basePath ? `${p.basePath.slice(1)}/` : '';
    for (const resource of p.resources) {
      assert(outputs.has(resourceOutput(resource)), `missing declared resource ${resource.path}`);
      assert.equal(productResourceUrl(resource), `${authority.origin}/${resource.path}`);
    }
    const manifest = JSON.parse(outputs.get(`${prefix}manifest.json`));
    const specification = JSON.parse(outputs.get(`${prefix}specification.json`));
    const rules = JSON.parse(outputs.get(`${prefix}rules.json`));
    assert.equal(manifest.canonical, p.base);
    assert.equal(manifest.version, p.version);
    assert.equal(manifest.majorVersion, p.majorVersion);
    assert.equal(manifest.versionName, p.versionName);
    assert.equal(manifest.name, `${p.label} ${p.versionName}`);
    assert.equal(manifest.updated, release.updated);
    assert.equal(specification.base, p.base);
    assert.equal(specification.version, p.version);
    assert.equal(specification.majorVersion, p.majorVersion);
    assert.equal(specification.versionName, p.versionName);
    assert.equal(specification.updated, release.updated);
    assert.equal(rules.version, p.version);
    assert.equal(rules.majorVersion, p.majorVersion);
    assert.equal(rules.versionName, p.versionName);
    assert.equal(release.version, p.version);
    assert.equal(release.majorVersion, p.majorVersion);
    assert.equal(release.versionName, p.versionName);
    if (p.isLatest) {
      assert.equal(p.version, latest);
      assert.equal(p.updated, authority.updated);
    }
    assert.equal(rules.ruleCount, pages.flatMap((page) => page.sections).flatMap((section) => section.rules).length);
    // The union publishes every section of every part, and a section URL is a
    // public contract (C22): a release may add a section, never drop one its
    // predecessor published.
    assert.equal(rules.sections.length, pages.flatMap((page) => page.sections).length, 'union section contract');
    const predecessor = previousRelease(p, products);
    if (predecessor)
      for (const page of predecessor.spec.pages) {
        const kept = new Set(pages.find((candidate) => candidate.slug === page.slug).sections.map((section) => section.id));
        for (const section of page.sections) assert(kept.has(section.id), `${p.version} drops /${page.slug}#${section.id}, which ${predecessor.version} published`);
      }
    for (const page of pages.filter((entry) => entry.slug !== 'common')) {
      const scoped = JSON.parse(outputs.get(`${prefix}${page.slug}/rules.json`));
      assert.equal(scoped.majorVersion, p.majorVersion);
      assert.equal(scoped.versionName, p.versionName);
      assert(scoped.sections.every((section) => section.platform === 'common' || section.platform === page.slug));
      assert(scoped.ruleCount < rules.ruleCount);
    }
  }
}

// The document budgets in product.js were declared, argued for and published in
// specification.json, and nothing measured them: by 2.5.0 four documents had
// outgrown theirs unnoticed. The current release is held to them here, by the
// bytes a reader downloads. An archived release was published under the budgets
// of its day and is frozen, so it is not judged again against today's numbers.
const DOCUMENT_BUDGETS = {
  'specification.json': 'specificationBytes',
  'tokens.json': 'tokensBytes',
  'contrast-pairs.json': 'contrastPairBytes',
  'motion.json': 'motionBytes',
  'components.json': 'componentBytes',
  'simt-design-skill.md': 'skillBytes',
  'living.json': 'livingBytes',
};
const PART_BUDGETS = { 'tokens.json': 'partTokensBytes', 'rules.json': 'partRulesBytes' };

function checkDocumentBudgets(outputs) {
  const size = (path) => Buffer.byteLength(outputs.get(path));
  for (const [path, key] of Object.entries(DOCUMENT_BUDGETS)) {
    assert(outputs.has(path), `missing budgeted document ${path}`);
    assert(size(path) <= budgetOf(key), `${path}: ${key} budget: ${size(path)}`);
  }
  for (const page of product.spec.pages.filter((p) => p.slug !== 'common'))
    for (const [file, key] of Object.entries(PART_BUDGETS)) {
      const path = `${page.slug}/${file}`;
      assert(size(path) <= budgetOf(key), `${path}: ${key} budget: ${size(path)}`);
    }
}

function checkRewrites(outputs) {
  const lines = outputs
    .get('_redirects')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  assert(lines.includes('/ /index.html 200'), 'root rewrite must be explicit and valid');
  assert(!lines.some((line) => line.includes('//') || line.startsWith(' ')), 'rewrites must not contain malformed paths');
  for (const line of lines.filter((entry) => entry.endsWith(' 200'))) {
    const [source, target, status, extra] = line.split(/\s+/);
    assert(source.startsWith('/') && target.startsWith('/') && status === '200' && extra === undefined, line);
    assert(outputs.has(target.slice(1)), `${line}: target must exist`);
  }
  assert(lines.includes('/cosmos-design / 301'));
  assert(lines.includes('/cosmos-design/* /:splat 301'));
  for (const line of [
    '/cosmos-design-skill.md /simt-design-skill.md 301',
    '/styles/cosmos-design.css /styles/site.css 301',
    '/assets/cosmos-design.js /assets/site.js 301',
    '/images/cosmos-design-system.png /images/simt-design-system.png 301',
    '/fonts/cosmos/* /fonts/:splat 301',
    '/v/2.4.0/cosmos-design-skill.md /v/2.4.0/simt-design-skill.md 301',
    '/v/2.3.0/cosmos-design-skill.md /v/2.3.0/simt-design-skill.md 301',
  ])
    assert(lines.includes(line), `missing legacy redirect ${line}`);
}

function checkEnvelope(outputs) {
  for (const path of [
    '404.html',
    'robots.txt',
    'sitemap.xml',
    'releases.xml',
    '.well-known/security.txt',
    'llms.txt',
    'llms-full.txt',
    'humans.txt',
    '.well-known/ard.json',
    '.well-known/ai-catalog.json',
    '_headers',
  ])
    assert(outputs.has(path), `missing discovery surface ${path}`);
  const notFound = outputs.get('404.html');
  assert(notFound.includes('noindex, nofollow'));
  assert(!notFound.includes('rel="canonical"'));
  const sitemap = outputs.get('sitemap.xml');
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(listed.sort(), allRoutes.filter((route) => route.inSitemap).map(productRouteUrl).sort());
  assert(outputs.get('robots.txt').includes(`Sitemap: ${canonicalUrl('/sitemap.xml')}`));
  assert.equal(outputs.get('.well-known/ard.json'), outputs.get('.well-known/ai-catalog.json'));
  const catalog = JSON.parse(outputs.get('.well-known/ard.json'));
  assert.equal(catalog.host.documentationUrl, authority.origin);
  assert.equal(catalog.products[0].url, authority.origin);
  assert.equal(catalog.products[0].version, product.version);
  assert.equal(catalog.products[0].majorVersion, product.majorVersion);
  assert.equal(catalog.products[0].versionName, product.versionName);
  assert.equal(catalog.products[0].updatedAt, `${product.updated}T00:00:00Z`);
  for (const entry of catalog.entries) {
    assert.equal(entry.version, product.version);
    assert.equal(entry.majorVersion, product.majorVersion);
    assert.equal(entry.versionName, product.versionName);
    assert.equal(entry.updatedAt, `${product.updated}T00:00:00Z`);
    assert(entry.url.startsWith(`${authority.origin}/`));
  }
  const feed = outputs.get('releases.xml');
  assert(feed.includes(`<title>${product.label} ${product.versionName} ${product.version}</title>`));
  assert(feed.includes(`<updated>${product.updated}T00:00:00Z</updated>`));
  assert(feed.indexOf(product.version) < feed.indexOf('2.3.0'));
  const headers = outputs.get('_headers');
  for (const path of ['/robots.txt', '/sitemap.xml', '/releases.xml', '/llms.txt', '/llms-full.txt', '/.well-known/security.txt'])
    assert(headers.includes(`${path}\n`), `missing headers for ${path}`);
  assert(headers.includes('/*.kt\n  Content-Type: text/plain'), 'Kotlin source content type');
  assert(headers.includes('/*.api\n  Content-Type: text/plain'), 'ABI dump content type');
  assert(headers.includes('/libraries/*/captures/*.png\n  Content-Type: image/png'), 'native capture content type');
}

// Every authored stylesheet, not only the entry: site.less is an import index,
// so a guard that read only that file would pass while checking nothing.
export function stylesheetSources() {
  return readdirSync(join(root, 'styles'), { recursive: true })
    .map(String)
    .filter((path) => path.endsWith('.less'))
    .sort()
    .map((path) => [`styles/${path}`, read(`styles/${path}`)]);
}

export function logicalPropertyViolations(sources = stylesheetSources()) {
  const rules = [
    [/(?:^|[;{\s])(left|right)\s*:/m, 'logical placement'],
    [/(?:margin|padding|border)-(left|right)\s*:/, 'logical box properties'],
    [/text-align\s*:\s*(?:left|right)\b/, 'logical text alignment'],
  ];
  return sources.flatMap(([path, source]) =>
    rules.filter(([pattern]) => pattern.test(source)).map(([, rule]) => `${path} must use ${rule}`),
  );
}

// Transitional UI moves on the properties the latest edition publishes (C18):
// transform and opacity anywhere, and the layer-only properties (clip-path and
// filter in 2.5.0) only on a rule that promotes its own layer (isolation or a
// will-change naming the property) or on a view-transition snapshot, where the
// compositor animates them without a repaint of what is beneath. Colour, shadow
// and geometry changes therefore snap. A dialog may also hand display and
// overlay to the transition, which is how it animates out of the top layer;
// those two are discrete and never interpolate, and so is content-visibility,
// which a disclosure hands over so its panel stays rendered while it closes.
// The one length that may move is a reflow property (block-size in 2.5.0), and
// only on a disclosure's own panel, ::details-content (expandReveal, C18).
const governing = products.find((p) => p.version === latest).spec.motion;
const LAYER_ONLY = new Set(governing.LAYER_ONLY_PROPERTIES ?? []);
const REFLOW = new Set(governing.REFLOW_PROPERTIES ?? []);
const MOTION_PROPERTIES = new Set([
  ...governing.MOTION_PROPERTIES.filter((name) => !LAYER_ONLY.has(name) && !REFLOW.has(name)),
  'translate',
  'scale',
  'rotate',
]);
const DISCRETE_PROPERTIES = new Set(['display', 'overlay', 'content-visibility', 'none']);
const ownPanel = ({ selector }) => /::details-content\b/.test(selector);
const topLevelCommas = (value) => {
  const parts = [];
  let depth = 0;
  let part = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(part);
      part = '';
    } else part += ch;
  }
  return [...parts, part].map((item) => item.trim()).filter(Boolean);
};
// The rule a declaration at `index` sits in: its selector and its own body.
const enclosingRule = (source, index) => {
  let depth = 0;
  let open = index;
  while (open > 0) {
    open -= 1;
    if (source[open] === '}') depth += 1;
    else if (source[open] === '{' && depth-- === 0) break;
  }
  let close = index;
  for (depth = 0; close < source.length; close += 1) {
    if (source[close] === '{') depth += 1;
    else if (source[close] === '}' && depth-- === 0) break;
  }
  const head = source.slice(0, open);
  const selector = head.slice(Math.max(head.lastIndexOf('}'), head.lastIndexOf('{'), head.lastIndexOf(';')) + 1).trim();
  return { selector, body: source.slice(open + 1, close) };
};
const onOwnLayer = ({ selector, body }, property) =>
  /::view-transition-/.test(selector) ||
  /(?:^|[;\s])isolation\s*:\s*isolate\b/.test(body) ||
  new RegExp(`(?:^|[;\\s])will-change\\s*:[^;]*\\b${property}\\b`).test(body);
export function motionPropertyViolations(sources = stylesheetSources()) {
  const found = [];
  for (const [path, raw] of sources) {
    const source = raw.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of source.matchAll(/(?<![\w-])(transition(?:-property)?)\s*:\s*([^;]+);/g)) {
      const [, kind, value] = match;
      const list = topLevelCommas(value.replace(/\s*!important\s*$/, ''));
      const names = kind === 'transition' ? list.map((item) => item.split(/\s+/)[0]) : list;
      for (const name of names) {
        if (MOTION_PROPERTIES.has(name) || DISCRETE_PROPERTIES.has(name)) continue;
        if (LAYER_ONLY.has(name) && onOwnLayer(enclosingRule(source, match.index), name)) continue;
        if (REFLOW.has(name) && ownPanel(enclosingRule(source, match.index))) continue;
        found.push(`${path}: transition on ${name}${LAYER_ONLY.has(name) ? ' outside an isolated layer' : REFLOW.has(name) ? ' outside a disclosure panel' : ''}`);
      }
    }
    for (const [, name, body] of source.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
      const users = [...source.matchAll(new RegExp(`(?<![\\w-])animation(?:-name)?\\s*:[^;]*\\b${name}\\b`, 'g'))].map((use) => enclosingRule(source, use.index));
      for (const property of new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map(([, property]) => property))) {
        if (MOTION_PROPERTIES.has(property)) continue;
        if (LAYER_ONLY.has(property) && users.length && users.every((rule) => onOwnLayer(rule, property))) continue;
        found.push(`${path}: @keyframes ${name} animates ${property}${LAYER_ONLY.has(property) ? ' outside an isolated layer' : ''}`);
      }
    }
  }
  return found;
}

function checkAssets(outputs) {
  const sources = stylesheetSources();
  assert(sources.some(([path]) => path === 'styles/site.less'), 'the stylesheet guard must see the site entry');
  assert(sources.length > 1, 'the stylesheet guard must read the partials as well as the entry');
  assert.deepEqual(logicalPropertyViolations(sources), [], 'stylesheets must use logical properties (C20)');
  assert.deepEqual(motionPropertyViolations(sources), [], 'transitions and keyframes animate transform and opacity, and clip-path and filter only on their own layer (C18, C31)');
  for (const html of [...outputs].filter(([path]) => path.endsWith('.html')).map(([, value]) => value)) {
    for (const [, path] of html.matchAll(/(?:href|src)="(\/(?:assets|styles|images|fonts|libraries)\/[^" ]+)"/g))
      assert(existsSync(join(root, 'dist', path)), `missing self-hosted asset ${path}`);
  }
  checkStyleBudgets(outputs);
  checkClientBudgets(outputs);
  assert.deepEqual(undefinedCustomProperties(), [], 'every custom property a stylesheet reads must be defined');
  checkFonts();
}

// A page loads at most these faces: no more than three, within the byte budget,
// and no compiled sheet may ask for another weight. web-ui's sheets are inlined
// as they are, so a weight of theirs passes where the site answers the same
// selector with one it does load (styles/type.less).
const MAX_SITE_FACES = 3;
const askedWeight = (property, value) =>
  property === 'font-weight' ? value : property === 'font' ? /(?:^|\s)([1-9]\d\d|bold|bolder|lighter)(?=\s)/.exec(value)?.[1] : undefined;
export function unloadedWeights(rules) {
  const loaded = new Set([...SITE_FACES.map(({ weight }) => weight), 'normal', 'inherit']);
  const off = ([property, value]) => {
    const weight = askedWeight(property, value);
    return weight !== undefined && !weight.startsWith('var(') && !loaded.has(weight);
  };
  const answered = new Set(
    rules.filter((rule) => rule.layer === 'modes' && rule.declarations.some(([property, value]) => property === 'font-weight' && loaded.has(value))).map((rule) => rule.selector),
  );
  return rules.filter((rule) => rule.declarations.some(off) && !answered.has(rule.selector)).map((rule) => rule.selector);
}

function checkFonts() {
  assert(SITE_FACES.length <= MAX_SITE_FACES, `a page may load ${MAX_SITE_FACES} faces, not ${SITE_FACES.length}`);
  const initialFonts = SITE_FACES.reduce((sum, face) => sum + statSync(join(root, 'dist', siteFaceFile(face))).size, 0);
  assert(initialFonts <= budgetOf('initialFontsBytes'), `initial font budget: ${initialFonts}`);
  const sheets = [CORE_SHEET, ...STYLE_SHEETS.map(({ name }) => name), 'library-preview'];
  const rules = sheets.flatMap((name) => cssRules(readFileSync(join(root, 'dist', sheetPath(name)), 'utf8')));
  assert.deepEqual(unloadedWeights(rules), [], 'compiled sheets ask only for the weights the site loads');
}

// The site client: an entry, the modules it imports statically, the features it
// imports when a page's markup has their hook, and modules it loads on intent.
const CLIENT = join(root, 'dist');
const clientPath = (from, specifier) =>
  specifier.startsWith('/') ? specifier : join(dirname(from), specifier).replaceAll('\\', '/');
const clientSource = (path) => readFileSync(join(CLIENT, path), 'utf8');
const gz = (path) => gzipSync(readFileSync(join(CLIENT, path))).length;
function staticClosure(path, seen = new Set()) {
  if (seen.has(path)) return seen;
  seen.add(path);
  for (const [, specifier] of clientSource(path).matchAll(/^import\s[^;]*?from\s'([^']+)';/gm))
    staticClosure(clientPath(path, specifier), seen);
  return seen;
}
export function clientFeatures(entry = '/assets/site.js') {
  const source = clientSource(entry);
  const table = source.match(/const FEATURES = \[([\s\S]*?)\];/)?.[1] ?? '';
  const features = [...table.matchAll(/\['([^']+)', '([^']+)'\]/g)].map(([, hook, module]) => {
    const test = hook.startsWith('.')
      ? new RegExp(`class="[^"]*\\b${hook.slice(1)}\\b`)
      : new RegExp(`\\s${/^\[([a-z-]+)\]$/.exec(hook)?.[1]}[\\s=>]`);
    return { hook, module: clientPath(entry, module), test };
  });
  const lazy = [...source.matchAll(/import\('([^']+)'\)/g)]
    .map(([, specifier]) => clientPath(entry, specifier))
    .filter((path) => !features.some((feature) => feature.module === path));
  return { entry, features, lazy };
}

function checkClientBudgets(outputs) {
  const { entry, features, lazy } = clientFeatures();
  assert(features.length > 0, 'the site client must declare its features');
  for (const feature of features) assert(/^\/assets\//.test(feature.module) && existsSync(join(CLIENT, feature.module)), `missing feature module ${feature.module}`);
  const core = staticClosure(entry);
  const coreBytes = [...core].reduce((sum, path) => sum + gz(path), 0);
  assert(coreBytes <= budgetOf('jsGzipBytes'), `core JS gzip budget: ${coreBytes}`);
  for (const path of lazy) {
    const bytes = [...staticClosure(path)].filter((file) => !core.has(file)).reduce((sum, file) => sum + gz(file), 0);
    assert(bytes <= budgetOf('jsLazyModuleGzipBytes'), `${path}: lazy module gzip budget: ${bytes}`);
  }
  // The seed engine is fetched by the lab on a reader's first colour of their
  // own, so it is a lazy module like any other, and the lab must still fetch it.
  if (existsSync(join(CLIENT, 'assets/engine/seed.js'))) {
    const engine = [...staticClosure('/assets/engine/seed.js')];
    assert.deepEqual(engine, ['/assets/engine/seed.js', '/assets/engine/color.js'], 'the engine is the seed module and its colour module');
    const bytes = engine.reduce((sum, file) => sum + gz(file), 0);
    assert(bytes <= budgetOf('jsLazyModuleGzipBytes'), `seed engine gzip budget: ${bytes}`);
    assert(outputs.get('lab/index.html')?.includes('"engine":"/assets/engine/seed.js"'), 'the lab names the engine it fetches');
  }
  // Every published client module is reachable from the entry, so nothing ships
  // that no page can run.
  const reachable = new Set(core);
  for (const path of [...features.map((feature) => feature.module), ...lazy]) staticClosure(path, reachable);
  const published = readdirSync(join(CLIENT, 'assets')).filter((file) => file.endsWith('.js') && file !== 'library-preview.js');
  assert.deepEqual(published.map((file) => `/assets/${file}`).filter((path) => !reachable.has(path)), [], 'unreachable client modules');
  for (const [path, html] of outputs) {
    if (!path.endsWith('.html') || !html.includes('src="/assets/site.js"')) continue;
    const loaded = new Set(core);
    for (const feature of features) if (feature.test.test(html)) staticClosure(feature.module, loaded);
    const bytes = [...loaded].reduce((sum, file) => sum + gz(file), 0);
    assert(bytes <= budgetOf('jsRouteGzipBytes'), `${path}: route JS gzip budget: ${bytes}`);
  }
}

// The styles take the client's shape: a core every route loads and feature sheets
// a route links when its body holds the feature (src/site/stylesheets.js). The
// core, each sheet and each route's linked total have budgets of their own, and a
// sheet that no route links and no module fetches fails, so nothing ships unused.
function checkStyleBudgets(outputs) {
  const bytes = new Map([CORE_SHEET, ...STYLE_SHEETS.map(({ name }) => name)].map((name) => [name, gzipSync(readFileSync(join(root, 'dist', sheetPath(name)))).length]));
  assert(bytes.get(CORE_SHEET) <= budgetOf('cssGzipBytes'), `core CSS gzip budget: ${bytes.get(CORE_SHEET)}`);
  for (const { name } of STYLE_SHEETS) assert(bytes.get(name) <= budgetOf('cssSheetGzipBytes'), `${name}.css: sheet CSS gzip budget: ${bytes.get(name)}`);
  const linked = new Set();
  const parsed = new Map();
  const rulesOf = (name) => {
    if (!parsed.has(name)) parsed.set(name, cssRules(readFileSync(join(root, 'dist', sheetPath(name)), 'utf8')));
    return parsed.get(name);
  };
  const aliveness = [];
  for (const [path, html] of outputs) {
    if (!path.endsWith('.html') || !html.includes('src="/assets/site.js"')) continue;
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="\/styles\/([\w-]+)\.css">/g)].map(([, name]) => name);
    assert.equal(sheets[0], CORE_SHEET, `${path}: the core sheet loads first`);
    assert.deepEqual(sheets.slice(1), sheetsFor(html), `${path}: links exactly the sheets its body asks for`);
    for (const name of sheets) linked.add(name);
    const total = sheets.reduce((sum, name) => sum + bytes.get(name), 0);
    assert(total <= budgetOf('cssRouteGzipBytes'), `${path}: route CSS gzip budget: ${total}`);
    aliveness.push(...alivenessViolations(path, sheets.flatMap((name) => rulesOf(name)), html));
  }
  assert.deepEqual(aliveness, [], 'every route spends within its form factor’s aliveness budget (C10, C40)');
  const client = readdirSync(join(root, 'client')).map((file) => readFileSync(join(root, 'client', file), 'utf8')).join('\n');
  for (const { name, lazy } of STYLE_SHEETS) {
    if (lazy) assert(client.includes(`'${sheetPath(name)}'`), `${name}.css: no client module fetches this sheet`);
    else assert(linked.has(name), `${name}.css: no route links this sheet`);
  }
}

// A custom property read with var() and defined nowhere resolves to nothing:
// the toast's shadow named a token that was never published, so it had none.
// Properties the generator writes inline are named here, with where they are set.
// --travel is each hero node's arc of entrance, written by specimens.js, and
// --icon-* are the icon set's line and tint, written by icons-page.js.
const INLINE_PROPERTIES = new Set(['--swatch', '--progress', '--travel', '--icon-line', '--icon-line-small', '--icon-tint']);
export function undefinedCustomProperties(sources = stylesheetSources()) {
  const shared = readFileSync(join(root, '../web-ui/src/scroll-to-top.css'), 'utf8');
  const all = [...sources.map(([, source]) => source), shared].join('\n');
  const defined = new Set([...all.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(([, name]) => name));
  // A read with a fallback, var(--x, value), is optional by design; only a bare
  // read can resolve to nothing.
  const used = new Set([...all.matchAll(/var\((--[a-z0-9-]+)\s*\)/g)].map(([, name]) => name));
  return [...used].filter((name) => !defined.has(name) && !INLINE_PROPERTIES.has(name)).sort();
}

// The palette's index points into the pages generated beside it. Every link and
// anchor it names must exist, so a search never lands on a missing rule.
function checkSearchIndexes(outputs) {
  const idsOf = new Map();
  const ids = (file) => {
    if (!idsOf.has(file)) idsOf.set(file, new Set([...outputs.get(file).matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id)));
    return idsOf.get(file);
  };
  for (const p of products) {
    const indexPath = `${p.basePath ? `${p.basePath.slice(1)}/` : ''}search.json`;
    const index = JSON.parse(outputs.get(indexPath) ?? 'null');
    assert(index, `missing search index ${indexPath}`);
    assert.equal(index.version, p.version, `${indexPath}: version`);
    const rules = index.entries.filter((entry) => entry.type === 'rule' && entry.level !== 'retired');
    assert.equal(rules.length, JSON.parse(outputs.get(indexPath.replace('search.json', 'rules.json'))).ruleCount, `${indexPath}: every rule indexed`);
    // A retired ID is indexed at its tombstone, so a search for it still lands (C22).
    const stones = index.entries.filter((entry) => entry.level === 'retired').map((entry) => entry.id);
    assert.deepEqual(stones.toSorted(), Object.keys(p.spec.release.retired ?? {}).toSorted(), `${indexPath}: every retired rule indexed`);
    for (const entry of index.entries.filter((item) => item.url)) {
      const [path, fragment] = entry.url.split('#');
      const file = path.endsWith('.json') || path.endsWith('.md') || path.endsWith('.css') ? path.slice(1) : `${path === '/' ? '' : `${path.slice(1)}/`}index.html`;
      assert(outputs.has(file), `${indexPath}: ${entry.url} has no generated document`);
      if (fragment) assert(ids(file).has(fragment), `${indexPath}: ${entry.url} names a missing anchor`);
    }
    const gzipBytes = gzipSync(outputs.get(indexPath)).length;
    assert(gzipBytes <= budgetOf('searchIndexGzipBytes'), `${indexPath}: search index gzip budget: ${gzipBytes}`);
  }
}

function checkBuilt(outputs) {
  for (const [path, expected] of outputs) {
    const file = join(root, 'dist', path);
    assert(existsSync(file), `missing built output dist/${path}`);
    assert.equal(readFileSync(file, 'utf8'), expected, `built output drift: dist/${path}`);
  }
  const config = read('wrangler.jsonc');
  assert(config.includes('"name": "simt-design"'));
  assert(config.includes('"html_handling": "none"'));
  assert(config.includes('"workers_dev": false'));
  assert(config.includes('"pattern": "design.simt.app"'));
  assert(config.includes('"zone_name": "simt.app"'));
}

export function verify({ built = false } = {}) {
  build({ check: true });
  const outputs = generatedOutputs();
  for (const path of outputs.keys()) {
    assert(!path.startsWith('/') && !path.includes('//') && !path.includes('..'), `unsafe output path ${path}`);
  }
  checkRoutes(outputs);
  checkLibraries(outputs);
  checkResources(outputs);
  checkDocumentBudgets(outputs);
  checkRewrites(outputs);
  checkEnvelope(outputs);
  checkSearchIndexes(outputs);
  if (built) {
    checkBuilt(outputs);
    checkAssets(outputs);
    checkLibraryAssets();
  }
  console.log(`Design: ${allRoutes.length} routes (${products.length - 1} versioned), ${JSON.parse(outputs.get('rules.json')).ruleCount} rules and ${outputs.size} deterministic outputs verified.`);
  return outputs.size;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    verify({ built: process.argv.includes('--built') });
  } catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
}
