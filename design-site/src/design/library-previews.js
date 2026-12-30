import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname, posix, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { arrowUpRight } from '../../../web-ui/src/icons/data/arrow-up-right.mjs';
import { moon } from '../../../web-ui/src/icons/data/moon.mjs';
import { pause } from '../../../web-ui/src/icons/data/pause.mjs';
import { play } from '../../../web-ui/src/icons/data/play.mjs';
import { sun } from '../../../web-ui/src/icons/data/sun.mjs';
import { siteStylesheets } from '../site/font-families.js';
import { codeBlock, downGlyph, esc, glyph } from '../site/html.js';
import { loadNativeLibrary, nativeCoverage, nativeLibraryPage } from './native-library.js';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// The site's two font properties and what they need, for a document of its own.
const typeStyle = readFileSync(resolve(siteRoot, 'styles/type.less'), 'utf8');
const registry = JSON.parse(readFileSync(resolve(siteRoot, 'libraries.json'), 'utf8'));
const featureExports = {
  theme: ['initTheme', 'shiftProfile'],
  motion: ['initMotion'],
  reveal: ['observeReveals'],
  ambient: ['pauseOffscreen'],
  header: ['trackHeader'],
  sections: ['trackSections'],
  pointer: ['initPointerScene'],
  performance: ['detectPerformance'],
  select: ['initSelect', 'renderSelect', 'syncSelect'],
  components: ['initComponents', 'selectTab', 'initBearing', 'renderBearing', 'confirmAction', 'initCommandPalette', 'showToast', 'completeMark', 'pulseBadge', 'renderTicker', 'runAction', 'setProgress', 'updateTicker'],
};
const featureLabels = {
  theme: 'Theme preference',
  motion: 'Motion preference',
  reveal: 'Viewport reveals',
  ambient: 'Offscreen pause',
  header: 'Scrolled header',
  sections: 'Active section',
  pointer: 'Pointer scene',
  performance: 'Performance tier',
  select: 'Select and multi-select',
  components: 'SIMT components',
};
const previewChrome = (library) => `<header class="preview-header" data-header>
  <a class="preview-brand" href="${library.url}" target="_top">${libraryMark(library, 24, 'preview-brand-mark')}${esc(library.metadata.name)} <span>v${esc(library.metadata.version)}</span></a>
  <div class="preview-controls">
    <span class="preview-performance">Performance: <strong data-runtime-performance>Auto</strong></span>
    <button class="icon-button" type="button" data-theme-toggle aria-label="Switch theme">
      ${glyph(sun, 19, 'icon icon--to-light')}
      ${glyph(moon, 19, 'icon icon--to-dark')}
    </button>
    <button class="icon-button" type="button" data-motion-toggle aria-label="Pause motion">
      ${glyph(play, 19, 'icon icon--play')}
      ${glyph(pause, 19, 'icon icon--pause')}
    </button>
  </div>
</header>`;

const packagePath = (value) => String(value).replace(/^\.\//, '');
// A static or dynamic import or a re-export of a relative path, or a CSS import.
export const RELATIVE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+(?:url\()?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
// Modules a package declares as carried by the package alone are not published:
// generated data its source publishes itself, and what a browser cannot load.
// An entry ending in `/` is a folder, of which only the files that a published
// one imports are published.
const sourceFiles = (packageRoot, packageOnly = []) => {
  const excluded = packageOnly.map(packagePath);
  const folders = excluded.filter((entry) => entry.endsWith('/'));
  const inFolder = (path) => folders.some((folder) => `src/${path}`.startsWith(folder));
  const sourceRoot = resolve(packageRoot, 'src');
  const walk = (directory) =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const absolute = resolve(directory, entry.name);
      return entry.isDirectory() ? walk(absolute) : [relative(sourceRoot, absolute).split('\\').join('/')];
    });
  const sources = walk(sourceRoot).filter((path) => /\.(?:mjs|css)$/.test(path));
  const published = new Set(sources.filter((path) => !excluded.includes(`src/${path}`) && !inFolder(path)));
  // A set is walked with what is added to it, so imports of imports follow.
  for (const file of published) {
    for (const [, target] of readFileSync(resolve(sourceRoot, file), 'utf8').matchAll(RELATIVE_IMPORT)) {
      const path = posix.join(posix.dirname(file), target);
      if (inFolder(path) && sources.includes(path)) published.add(path);
    }
  }
  return [...published].sort();
};
const exportNames = (source) =>
  [...source.matchAll(/export\s*\{([^}]+)\}/g)]
    .flatMap(([, names]) => names.split(','))
    .map((name) => name.trim().split(/\s+as\s+/).at(-1))
    .filter(Boolean);
const cssClasses = (source) =>
  [...new Set([...source.matchAll(/\.(-?[_a-zA-Z]+[\w-]*)/g)].map(([, name]) => name))].sort();
const markupClasses = (markup) =>
  new Set(
    [...markup.matchAll(/class="([^"]+)"/g)].flatMap(([, value]) => value.split(/\s+/)).filter(Boolean),
  );
const bindPackageManifest = (manifest, packageName) => {
  const bind = (value) =>
    typeof value === 'string' ? value.replaceAll(`@simt/${manifest.id}`, packageName) : value;
  return {
    ...manifest,
    description: bind(manifest.description),
    usage: bind(manifest.usage),
    components: manifest.components.map((component) => ({
      ...component,
      description: bind(component.description),
      usage: bind(component.usage),
      markup: bind(component.markup),
    })),
  };
};

async function loadLibrary(config) {
  if (!/^[a-z0-9-]+$/.test(config.id)) throw new Error(`Unsafe library id: ${config.id}`);
  if (!['web', 'native'].includes(config.kind)) throw new Error(`Unsupported library kind: ${config.kind}`);
  const packageRoot = resolve(siteRoot, config.packageDirectory);
  const manifestFile = config.manifest ?? 'preview.manifest.js';
  const manifestPath = resolve(packageRoot, manifestFile);
  const rawManifest = (await import(pathToFileURL(manifestPath).href)).default;
  if (rawManifest.id !== config.id) throw new Error(`${config.id}: manifest id does not match the registry`);
  const ids = rawManifest.components.map((component) => component.id);
  if (new Set(ids).size !== ids.length) throw new Error(`${config.id}: preview component ids must be unique`);

  const native = config.kind === 'native' ? loadNativeLibrary(packageRoot, rawManifest) : null;
  const metadata =
    native?.metadata ??
    JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));
  const manifest = native?.manifest ?? bindPackageManifest(rawManifest, metadata.name);
  const files = native?.files ?? sourceFiles(packageRoot, metadata.packageOnly);
  const sources = native?.sources ?? new Map(
    files.map((path) => [path, readFileSync(resolve(packageRoot, 'src', path), 'utf8')]),
  );
  const runtimeEntry = packagePath(metadata.exports?.['.'] ?? 'src/index.mjs');
  const bootstrapEntry = packagePath(metadata.exports?.['./bootstrap'] ?? 'src/bootstrap.mjs');
  const bootstrap =
    config.kind === 'web'
      ? (await import(pathToFileURL(resolve(packageRoot, bootstrapEntry)).href)).preferenceBootstrap()
      : null;
  const route = `libraries/${config.id}`;
  return {
    ...config,
    ...native,
    packageRoot,
    metadata,
    manifest,
    manifestFile,
    files,
    sources,
    runtimeEntry,
    bootstrap,
    route,
    path: route,
    previewPath: config.kind === 'web' ? `${route}/preview` : null,
    url: `/${route}/`,
    previewUrl: config.kind === 'web' ? `/${route}/preview/` : null,
    runtimeUrl: config.kind === 'web' ? `/${route}/runtime/${runtimeEntry}` : null,
    packageUrl: config.kind === 'web' ? `/${route}/package.json` : null,
    manifestUrl: `/${route}/preview.manifest.js`,
    stylesheet: metadata.exports?.['./styles.css']
      ? `/${route}/runtime/${packagePath(metadata.exports['./styles.css'])}`
      : null,
    // The component sheets a manifest asks for, by their public export.
    componentStylesheets: (manifest.stylesheets ?? []).map((name) => {
      if (!metadata.exports?.[name]) throw new Error(`${config.id}: ${name} is not a public stylesheet export`);
      return `/${route}/runtime/${packagePath(metadata.exports[name])}`;
    }),
  };
}

export const libraries = await Promise.all((registry.libraries ?? []).map(loadLibrary));
export const publishedLibraries = libraries.filter((library) => library.published);
export const webLibraries = publishedLibraries.filter((library) => library.kind === 'web');
export const nativeLibraries = publishedLibraries.filter((library) => library.kind === 'native');

export function libraryPreviewRewrites(library) {
  if (library.kind !== 'web') return [];
  const clean = `/${library.previewPath}`;
  return [`${clean} ${clean}/index.html 200`, `${clean}/ ${clean}/index.html 200`];
}

export function libraryCoverage(library) {
  if (library.kind === 'native') return nativeCoverage(library);
  const markup = `${previewChrome(library)}\n${library.manifest.components.map((component) => component.markup).join('\n')}`;
  const demonstrated = markupClasses(markup);
  const stylesheetSource = library.files
    .filter((path) => path.endsWith('.css'))
    .map((path) => library.sources.get(path))
    .join('\n');
  const declared = cssClasses(stylesheetSource);
  const rootSource = library.sources.get(library.runtimeEntry) ?? '';
  const exports = exportNames(rootSource);
  const activeExports = new Set((library.manifest.features ?? []).flatMap((feature) => featureExports[feature] ?? []));
  const referenced = new Set(library.manifest.components.flatMap((component) => component.source ?? []));
  return {
    classCount: declared.length,
    undemonstratedClasses: declared.filter((name) => !demonstrated.has(name)),
    exports,
    undemonstratedExports: exports.filter((name) => !activeExports.has(name)),
    unreferencedFiles: library.files.filter((path) => !referenced.has(`src/${path}`)),
  };
}

const kindLabel = (library) => (library.kind === 'web' ? 'Live web playground' : 'Native preview catalog');
const libraryMark = (library, size, className) =>
  library.mark ? `<img class="${className}" src="${esc(library.mark)}" width="${size}" height="${size}" alt="">` : '';

export function librariesOverviewBody() {
  return `<main id="main-content"><section class="library-hero"><div><p class="eyebrow">SHARED LIBRARIES</p><h1>Libraries you can inspect.</h1><p class="hero-lede">The Design site discovers published SIMT libraries from one registry, reads their package metadata and renders their preview catalog without a framework.</p></div><aside class="library-package" aria-label="Preview registry"><span class="library-status"><span class="status-indicator" aria-hidden="true"></span>${publishedLibraries.length} published</span><strong>Package-owned manifests</strong><p>Add a library once. Add a component with one preview entry.</p></aside></section><section class="library-grid" aria-label="Published libraries">${publishedLibraries
    .map(
      (library) => `<article class="library-card">${libraryMark(library, 56, 'library-card-mark')}<div class="library-card-head"><span class="library-kind">${kindLabel(library)}</span><span class="library-version">v${esc(library.metadata.version)}</span></div><h2><a href="${library.url}">${esc(library.metadata.name)}</a></h2><p>${esc(library.manifest.description)}</p><dl class="library-facts"><div><dt>Components</dt><dd>${library.manifest.components.length}</dd></div><div><dt>Source files</dt><dd>${library.files.length}</dd></div><div><dt>Runtime</dt><dd>${library.kind === 'web' ? 'Local ESM + CSS' : 'Native captures'}</dd></div></dl><a class="text-link" href="${library.url}">Open ${esc(library.id)} catalog <span aria-hidden="true">↗</span></a></article>`,
    )
    .join('')}</section><section class="library-section library-note"><p class="eyebrow">AUTOMATIC BY DEFAULT</p><h2>One registry. Package-owned previews.</h2><p>The registry supplies the package location and preview kind. Package metadata or the native manifest supplies the name, version and platforms. Authored examples carry their usage contracts; source publication, ABI discovery and coverage are read from the package itself.</p></section></main>`;
}

/** Every public entry point: a `*` export is listed once per file it reaches. */
export function publicExports({ metadata, files }) {
  return Object.entries(metadata.exports ?? {}).flatMap(([name, target]) => {
    if (!name.includes('*')) return [[name, target]];
    const [head, tail] = target.split('*');
    return files
      .map((file) => `./src/${file}`)
      .filter((file) => file.startsWith(head) && file.endsWith(tail))
      .map((file) => [name.replace('*', file.slice(head.length, file.length - tail.length)), file]);
  });
}

export function libraryPageBody(library) {
  if (library.kind === 'native') return nativeLibraryPage(library);
  const coverage = libraryCoverage(library);
  const exports = publicExports(library);
  return `<main id="main-content"><div class="breadcrumb"><a href="/">Design</a><span aria-hidden="true">/</span><a href="/libraries/">Libraries</a><span aria-hidden="true">/</span><span>${esc(library.id)}</span></div><section class="library-hero"><div><div class="library-identity">${libraryMark(library, 56, 'library-hero-mark')}<p class="eyebrow">${esc(library.metadata.name.toUpperCase())}</p></div><h1>${esc(library.manifest.title)}</h1><p class="hero-lede">${esc(library.manifest.description)}</p><div class="hero-actions simt-craft"><a class="simt-action simt-action--primary simt-action--large" href="#live-preview"><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Open live preview</span>${downGlyph}</a><a class="simt-action simt-action--secondary simt-action--large" href="${library.packageUrl}"><span class="simt-label">Package metadata</span>${glyph(arrowUpRight)}</a></div></div><aside class="library-package" aria-label="Package facts"><span class="library-status"><span class="status-indicator" aria-hidden="true"></span>LIVE SOURCE</span><strong>v${esc(library.metadata.version)}</strong><p>${esc(library.metadata.description)}</p><dl class="library-facts"><div><dt>Components</dt><dd>${library.manifest.components.length}</dd></div><div><dt>Source files</dt><dd>${library.files.length}</dd></div><div><dt>Dependencies</dt><dd>${Object.keys(library.metadata.dependencies ?? {}).length}</dd></div></dl></aside></section>
  <figure class="library-preview" id="live-preview"><figcaption class="library-preview-bar"><span><span class="status-indicator" aria-hidden="true"></span>Actual package source · isolated same-origin iframe</span><a href="${library.previewUrl}" target="_blank" rel="noopener">Open standalone <span aria-hidden="true">↗</span></a></figcaption><div class="library-frame"><iframe src="${library.previewUrl}" title="${esc(`${library.metadata.name} interactive playground`)}" loading="lazy"></iframe></div></figure>
  <section class="library-section" id="components" aria-labelledby="components-title"><p class="eyebrow">COMPONENT CATALOG</p><h2 id="components-title">Every authored example, generated.</h2><p>The cards below come from the package preview manifest. Their source references and contracts are rendered beside the example, so adding a component never requires editing the Design page template.</p><div class="library-component-list">${library.manifest.components
    .map(
      (component, index) => `<article class="library-component" id="component-${esc(component.id)}"><header><span>${String(index + 1).padStart(2, '0')}</span><div><h3>${esc(component.title)}</h3><p>${esc(component.description)}</p></div></header><div class="library-component-body"><div><h4>Usage</h4>${codeBlock(component.usage, `${component.title} usage`)}</div><aside><h4>Contracts</h4><ul>${(component.contracts ?? []).map((contract) => `<li><code>${esc(contract)}</code></li>`).join('')}</ul><h4>Source</h4><ul>${(component.source ?? []).map((path) => `<li><a href="/${library.route}/runtime/${esc(path)}" target="_blank" rel="noopener">${esc(path)}</a></li>`).join('')}</ul></aside></div></article>`,
    )
    .join('')}</div></section>
  <section class="library-section library-integration" id="integration" aria-labelledby="integration-title"><p class="eyebrow">INTEGRATION</p><h2 id="integration-title">Use the public entry points.</h2><p>The playground imports the package root, exactly as a consumer does. Browser storage remains a separate optional adapter and is not loaded here.</p>${codeBlock(library.manifest.usage, `${library.metadata.name} integration example`)}<div class="library-export-grid">${exports
    .map(
      ([name, target]) => `<a href="${name === './package.json' ? library.packageUrl : `/${library.route}/runtime/${esc(packagePath(target))}`}" target="_blank" rel="noopener"><code>${esc(name)}</code><span>${esc(packagePath(target))}</span></a>`,
    )
    .join('')}</div></section>
  <section class="library-section" id="runtime-contracts" aria-labelledby="runtime-title"><p class="eyebrow">RUNTIME CONTRACTS</p><h2 id="runtime-title">Behavior is explicit.</h2><div class="library-contract-grid">${(library.manifest.features ?? [])
    .map(
      (feature) => `<article><span>${esc(feature)}</span><h3>${esc(featureLabels[feature] ?? feature)}</h3><p>${esc((featureExports[feature] ?? []).join(' + ') || 'Preview manifest behavior')}</p></article>`,
    )
    .join('')}</div></section>
  <section class="library-section" id="source-coverage" aria-labelledby="coverage-title"><p class="eyebrow">AUTOMATIC COVERAGE</p><h2 id="coverage-title">New source appears without a template edit.</h2><p>The build publishes every <code>.mjs</code> and <code>.css</code> file under <code>src/</code> but those the package declares as package only and no published file imports, lists every root export and compares declared CSS classes with the preview markup. A new component needs only a manifest entry; until then, its source remains visible in this coverage report.</p><div class="library-coverage"><div><strong>${coverage.classCount}</strong><span>CSS classes discovered</span></div><div><strong>${coverage.exports.length}</strong><span>Root exports discovered</span></div><div><strong>${library.files.length}</strong><span>Source files published</span></div></div><details><summary>Inspect undemonstrated surface</summary><h3>CSS classes</h3><p>${coverage.undemonstratedClasses.length ? coverage.undemonstratedClasses.map((name) => `<code>.${esc(name)}</code>`).join(' ') : 'Every declared class appears in the playground chrome or a component example.'}</p><h3>Root exports</h3><p>${coverage.undemonstratedExports.length ? coverage.undemonstratedExports.map((name) => `<code>${esc(name)}</code>`).join(' ') : 'Every root export is initialized by a playground feature.'}</p><h3>Source files</h3><ul>${library.files.map((path) => `<li><a href="/${library.route}/runtime/src/${esc(path)}" target="_blank" rel="noopener">src/${esc(path)}</a>${coverage.unreferencedFiles.includes(path) ? ' <span>not yet referenced by an example</span>' : ''}</li>`).join('')}</ul></details></section></main>`;
}

export function libraryPreviewDocument(library) {
  if (library.kind !== 'web') throw new Error(`${library.id}: native preview documents are not registered`);
  if (!library.stylesheet) throw new Error(`${library.id}: no public stylesheet export`);
  const config = {
    runtimeUrl: library.runtimeUrl,
    features: library.manifest.features,
    themeAdapter: library.themeAdapter ?? null,
  };
  const configJson = JSON.stringify(config).replaceAll('<', '\\u003c');
  const navigation = library.manifest.components
    .map((component) => `<a href="#${esc(component.id)}" data-nav-link>${esc(component.title)}</a>`)
    .join('');
  return `<!DOCTYPE html>
<!-- Generated from ${esc(library.metadata.name)} package metadata and preview.manifest.js. -->
<html lang="en" data-motion="system"><head><meta charset="UTF-8"><script>${library.bootstrap.replaceAll('<', '\\u003c')}</script><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="dark light"><title>${esc(library.metadata.name)} playground</title><meta name="description" content="${esc(library.manifest.description)}"><link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml">${siteStylesheets().map((href) => `<link rel="stylesheet" href="${href}">`).join('')}<link rel="stylesheet" href="${library.stylesheet}">${library.componentStylesheets.map((href) => `<link rel="stylesheet" href="${href}">`).join('')}<link rel="stylesheet" href="/styles/library-preview.css"><style>${typeStyle}</style>${library.tokenStylesheet ? `<link rel="stylesheet" href="${library.tokenStylesheet}">` : ''}</head>
<body class="preview-page" data-preview-library="${esc(library.id)}"><a class="preview-skip" href="#preview-main">Skip to playground</a>${previewChrome(library)}<nav class="preview-nav" aria-label="Playground components">${navigation}</nav><main class="preview-shell" id="preview-main"><section class="preview-hero"><p class="preview-kicker">LIVE PACKAGE SOURCE · v${esc(library.metadata.version)}</p><h1>Motion with a contract.</h1><p>Real ${esc(library.metadata.name)} modules and CSS, running locally. Toggle theme or motion, scroll the examples and move a fine pointer across the scene.</p><div class="preview-hero-actions"><a class="button button--primary" href="#actions">Explore controls <span aria-hidden="true">↓</span></a><a class="button button--ghost" href="${library.url}" target="_top">Read the catalog <span aria-hidden="true">↗</span></a></div></section>${library.manifest.components.map((component) => component.markup).join('\n')}</main><footer class="preview-footer"><span>${esc(library.metadata.name)} v${esc(library.metadata.version)}</span><a href="${library.url}" target="_top">Back to the Design catalog ↗</a></footer><script type="application/json" data-preview-config>${configJson}</script><script type="module" src="/assets/library-preview.js"></script></body></html>\n`;
}
