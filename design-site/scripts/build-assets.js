import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import less from 'less';
import { publishedLibraries, webLibraries } from '../src/design/library-previews.js';
import { CORE_SHEET, STYLE_SHEETS } from '../src/site/stylesheets.js';
import { latestVersion } from '../../design-spec/registry.js';
import { fontCdn } from '../src/site/font-cdn.js';
import { iconSet } from '../src/site/icon-files.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = resolve(root, 'dist');
const STATIC = resolve(root, 'static');
export const SITE_CLIENT_MODULES = readdirSync(resolve(root, 'client'))
  .filter((file) => file.endsWith('.js') && file !== 'library-preview.js')
  .sort();

// The latest edition's seed engine and the colour module it imports, with that
// one import pointed at its neighbour. A module that only re-exports another
// edition's (2.5.0's color.js re-exports 2.4.0's) is followed to the source, and
// an engine that imports anything else is refused rather than served broken.
function livingEngine() {
  const edition = resolve(root, '../design-spec/versions', latestVersion());
  const seedPath = resolve(edition, 'living/seed.js');
  if (!existsSync(seedPath)) return [];
  const follow = (path) => {
    const source = readFileSync(path, 'utf8');
    const target = /^export \* from '([^']+)';$/m.exec(source)?.[1];
    return target && !/^(?:export|import) (?!\* from)/m.test(source) ? follow(resolve(dirname(path), target)) : source;
  };
  const seed = readFileSync(seedPath, 'utf8');
  const imports = [...seed.matchAll(/^import .* from '([^']+)';$/gm)].map(([, from]) => from);
  if (imports.join() !== '../color.js') throw new Error(`The seed engine may import only ../color.js; it imports ${imports.join(', ')}`);
  const color = follow(resolve(edition, 'color.js'));
  if (/^import /m.test(color)) throw new Error('The colour module the engine imports must have no imports of its own');
  return [
    ['seed.js', seed.replace("from '../color.js';", "from './color.js';")],
    ['color.js', color],
  ];
}

/**
 * Publish everything that is not generated from src/design/:
 *   static/**            copied verbatim into dist/
 *   styles/site.less  compiled to dist/styles/site.css (the core)
 *   styles/sheets/*   compiled to dist/styles/{name}.css (feature sheets)
 *   client/*.js       the site entry and its feature modules, copied to dist/assets/
 *
 * The site envelope (index, 404, robots, sitemap, _redirects, llms.txt,
 * _headers, agent catalogs) is not written here: scripts/site.js generates it
 * from the standalone product descriptor, so one pipeline owns the list.
 */
export async function buildAssets({ check = false } = {}) {
  const outputs = new Map();

  // Less is compiled here rather than by a bundler: each sheet is one file with
  // no JS, and the Worker serves static assets only. The core and every feature
  // sheet in the table are compiled the same way.
  const sheets = [
    [CORE_SHEET, 'styles/site.less'],
    ...STYLE_SHEETS.map(({ name }) => [name, `styles/sheets/${name}.less`]),
  ];
  for (const [name, source] of sheets) {
    const entry = resolve(root, source);
    const rendered = await less.render(readFileSync(entry, 'utf8'), {
      filename: entry,
      paths: [resolve(root, 'styles')],
      javascriptEnabled: true,
    });
    // web-ui's sheets are inlined with the comments its readers want; a page does not.
    outputs.set(`styles/${name}.css`, rendered.css.replace(/\/\*[\s\S]*?\*\/\n?/g, ''));
  }

  // The site client is an entry plus feature modules it imports on demand, so
  // every module in client/ is published beside it. The library playground has
  // its own entry and is published below.
  for (const file of SITE_CLIENT_MODULES) {
    outputs.set(`assets/${file}`, readFileSync(resolve(root, 'client', file), 'utf8'));
  }

  // The seed engine (C41), for the living lab to load when a reader picks a
  // colour of their own. It is the specification's own module, so the lab derives
  // a theme with exactly the code the documents publish.
  for (const [file, source] of livingEngine()) outputs.set(`assets/engine/${file}`, source);

  // The font CDN (/font/): every package in fonts.json, read from its own
  // release files, so a font release reaches any site on the next build.
  for (const [path, contents] of fontCdn().outputs) outputs.set(path, contents);

  // The icon set (/icons/): its JSON and its archive, both from the package.
  for (const [path, contents] of iconSet().outputs) outputs.set(path, contents);

  outputs.set('assets/library-preview.js', readFileSync(resolve(root, 'client', 'library-preview.js'), 'utf8'));
  outputs.set('styles/library-preview.css', readFileSync(resolve(root, 'styles', 'library-preview.css'), 'utf8'));
  for (const library of webLibraries) {
    for (const file of library.files) {
      outputs.set(
        `${library.route}/runtime/src/${file}`,
        readFileSync(resolve(library.packageRoot, 'src', file), 'utf8'),
      );
    }
    outputs.set(`${library.route}/package.json`, readFileSync(resolve(library.packageRoot, 'package.json'), 'utf8'));
    outputs.set(
      `${library.route}/preview.manifest.js`,
      readFileSync(resolve(library.packageRoot, library.manifestFile), 'utf8'),
    );
  }
  for (const library of publishedLibraries.filter((entry) => entry.kind === 'native')) {
    for (const [file, source] of library.sources) {
      outputs.set(`${library.route}/source/src/${file}`, source);
    }
    for (const surface of library.apiSurfaces) {
      outputs.set(`${library.route}/api/${surface.path}`, surface.source);
    }
    for (const capture of library.captures) {
      outputs.set(
        `${library.route}/captures/${capture.capture}`,
        readFileSync(resolve(library.packageRoot, 'previews', capture.capture)),
      );
    }
    for (const source of library.captureSources) {
      outputs.set(`${library.route}/capture-source/${source.path}`, source.contents);
    }
    outputs.set(
      `${library.route}/preview.manifest.js`,
      readFileSync(resolve(library.packageRoot, library.manifestFile), 'utf8'),
    );
  }

  for (const [path, contents] of outputs) {
    const absolute = resolve(DIST, path);
    if (check) {
      let actual;
      try {
        actual = readFileSync(absolute);
      } catch {
        throw new Error(`Missing built file: dist/${path}`);
      }
      const matches = Buffer.isBuffer(contents)
        ? actual.equals(contents)
        : actual.equals(Buffer.from(contents));
      if (!matches) throw new Error(`Built output drift: dist/${path}. Run npm run build.`);
    } else {
      mkdirSync(dirname(absolute), { recursive: true });
      writeFileSync(absolute, contents);
    }
  }

  // static/ is authoritative for fonts, images and the icon. dist/ is emptied by
  // scripts/build.js before it writes; this only adds to it. It is checked as
  // well as written: a copy that silently did not happen left a page with no
  // stylesheet and no font, and nothing else in the pipeline looks at it.
  //
  // Finder writes .DS_Store into every directory it is shown, and static/ is
  // shown in Finder, so on any Mac that has visited this repository there is a
  // file here that is not an asset. Copying it verbatim would publish the
  // metadata at /.DS_Store and make both the checked set and the count the build
  // log reports depend on which machine built. A dotfile is therefore never an
  // asset: the two the origin genuinely answers, _headers and _redirects, are
  // written by scripts/site.js and never travel through here.
  const copied = readdirSync(STATIC, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => `${entry.parentPath.slice(STATIC.length + 1)}/${entry.name}`.replace(/^\//, ''));
  if (check) {
    for (const file of copied) {
      let actual;
      try {
        actual = readFileSync(resolve(DIST, file));
      } catch {
        throw new Error(`Missing static asset: dist/${file}. Run npm run build.`);
      }
      if (!actual.equals(readFileSync(resolve(STATIC, file)))) {
        throw new Error(`Built output drift: dist/${file}. Run npm run build.`);
      }
    }
  } else {
    mkdirSync(DIST, { recursive: true });
    cpSync(STATIC, DIST, { recursive: true, filter: (from) => !basename(from).startsWith('.') });
  }

  // Every file this module puts on disk, because the count is what the build log
  // claims it wrote and `outputs.size` alone was two of the several dozen.
  return outputs.size + copied.length;
}

/**
 * Cache policy. Fingerprint-free URLs are revalidated so a specification release
 * is visible immediately; the fonts and the hero sky are content-stable and get
 * a long immutable window. The design exports also pin their content type,
 * because the extension alone leaves .md and .json at the mercy of whatever the
 * edge guesses for an unknown type.
 */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });
  buildAssets({ check: process.argv.includes('--check') })
    .then((count) =>
      console.log(`Assets: ${count} files ${process.argv.includes('--check') ? 'verified' : 'written'}.`),
    )
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
