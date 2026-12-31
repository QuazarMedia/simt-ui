import { authority, canonicalUrl } from './authority.js';
import { latestVersion, listVersions, loadSpec, majorVersion, versionName } from '../../../design-spec/registry.js';
import { skillRuleIds } from '../design/skill.js';
import { livingResources } from './living.js';
import { libraryPreviewRewrites, publishedLibraries, webLibraries } from '../design/library-previews.js';

// A gallery route per family is only worth publishing if each stays inside the
// per-route HTML budget, so the family list is owned by the registry rather than
// typed here: a family added there gets a route here, and `npm run check` refuses
// a family page that would breach the budget.

// This Worker publishes the latest version at its canonical origin root, and
// every available Design version under /v/<version>.
export const slug = 'design';
export const versions = listVersions();
export const latest = latestVersion();

const label = 'SIMT Design';
const AGENT_SKILL_MEDIA_TYPE = 'text/markdown; profile="urn:air:agent-skills"';
const partSlug = (s) => s.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

/**
 * Byte budgets for this product's published documents. They live with the
 * product rather than in a shared constant so each product is held to its own
 * size, and so a number nobody intends to hold can never be the reason a new
 * product ships. The measured contrast pairs get their own budget because they
 * are the one block a routine build does not read (C05, C22).
 */
export const budgets = {
  // Raw HTML per route. 80 KiB held through 2.4.0. 2.5.0's common part adds a
  // section and new rules (review 0002), and the common part is the
  // specification itself, so the budget follows the content rather than the
  // content being cut to fit. Raised to 96 KiB on 2026-12-11 at the owner's
  // direction, after the markup was slimmed first (E01, 1.4 KB). A reader pays
  // about 30% of it in transfer: /common is 24.4 KB gzip.
  // Raised to 128 KiB on 2026-12-11 at the owner's direction to stop limiting the
  // visuals (plan 0003): the living layer adds a common section with six tables
  // and C36 to C41, so /common measured 114 055 B raw and 31.7 KB gzip. The
  // section is the specification, so it is published whole rather than cut.
  // Raised to 160 KiB on 2026-12-11 at the owner's direction (plan 0004): the
  // craft section adds three tables, one row per crafted component, and C42 to
  // C44 with P15, so /common measured 133 772 B raw. The headroom is for the
  // native renderers that read the same tables next.
  htmlBytesPerRoute: 163840,
  // The styles are a core every route loads plus feature sheets a route links
  // when its body holds the feature (src/site/stylesheets.js). One 18 KB sheet
  // used to carry every feature to every route, 2.5 KB under the old 20 KiB
  // ceiling, so any visual work broke it. That ceiling now holds each route's
  // linked total instead of the one file, which keeps the same limit on what a
  // reader downloads while a feature grows only against its own budget. The core
  // keeps the published name, cssGzipBytes, with a budget of its own.
  // Raised from 10 to 12 KiB on 2026-12-11 (plan 0003): tokens.css now carries the
  // living layer's variables (seven springs as linear() curves, the depth planes,
  // fluid type, and four materials resolved for every profile with their
  // fallbacks), which every route needs for the glass header and the profile
  // reveal. The core measured 11 347 B gzip with them.
  cssGzipBytes: 12288,
  cssSheetGzipBytes: 8192,
  // Raised to 28 KiB on 2026-12-11 at the owner's direction (plan 0004): a route
  // that shows crafted components links the craft sheet, the reference
  // implementation of C42 to C44 (7.8 KB gzip), so the gallery index measured
  // 21 524 B with the core and the gallery sheet.
  cssRouteGzipBytes: 28672,
  // The client is a core every page runs plus feature modules a page loads only
  // when its markup asks for them. This was one 6 KiB file that every page
  // downloaded whole, and it stood 17 B under this ceiling: any fix to any
  // feature broke the build. The core is now the entry and every module it
  // imports statically, measured together, so the number means what a page
  // pays before any feature.
  jsGzipBytes: 6144,
  // The core plus the features one route's HTML loads, summed per route. The
  // site is a public web page, so P09's 30 KiB applies to it; this holds every
  // route to half of that, so the site stays a conforming example by a clear
  // margin rather than by a number sized to today's heaviest page.
  jsRouteGzipBytes: 15360,
  // A module loaded on intent rather than on page load, such as the palette.
  jsLazyModuleGzipBytes: 8192,
  // The palette's index carries every rule with its acceptance text, and is
  // fetched on the first search only. Raised from 32 KiB to 40 KiB on
  // 2026-12-11 (plan 0003): the living layer's ten rules and their acceptance
  // text took the 2.5.0 index to 32 857 B gzip, and a reader pays it only when
  // they first search.
  searchIndexGzipBytes: 40960,
  libraryPreviewJsGzipBytes: 4096,
  libraryPreviewCssGzipBytes: 6144,
  // Every web package source file is published for inspection. The shared footer
  // and scroll-to-top control added 11 890 B to the 31 954 B baseline; this leaves
  // room for the next component rather than sizing the ceiling to today's total.
  // Raised on 2026-12-25 at the owner's direction, from 48 to 112 KiB and then to
  // 256 KiB: the package now implements every web component the specification
  // publishes, and the site's own copy of their styles is gone. No page loads it
  // whole; a page's own download is held by the preview budgets above.
  libraryRuntimeBytes: 256 * 1024,
  // app-ui's published source, ABI and captures. Raised from 1 MiB on 2026-12-25 at
  // the owner's direction, when they measured 1 160 124 B; no page loads them whole.
  libraryNativeAssetsBytes: 1536 * 1024,
  initialFontsBytes: 122880,
  // The index is what an agent reads first; keep it small enough that it always is.
  // Raised twice, from 24 KiB and then 26 KiB, and the growth is content rather
  // than rules or tokens: the index measured 17 766 B when the ceiling was set,
  // and the phases that added motion motifs, the component registry, the
  // galleries and the verification each added a generated table to it and the
  // release notes for that phase — 17 766, then 21 577, 22 949, 24 599, 25 265
  // and 26 829. Rules and tokens still live in their own documents; what grew
  // here is the map and the record of how it changed.
  //
  // This raise is the point at which the ceiling should be read as a smell
  // rather than obeyed. The release notes are 10 846 of these bytes, so four
  // fifths of the growth across four phases has been prose about the phases, and
  // Back to the original 24 KiB. The ceiling had to be raised twice, to 26 and then
  // 28, because the release notes had grown to be the larger half of this index and
  // a defect fix worth 205 B was nearly deleted to stay under a limit the notes
  // themselves created. The notes now live only in changelog.md and the index points
  // at them, so this measures the map again: 15.6 KiB, of which the pages, the rule
  // index and the provenance are the whole content.
  specificationBytes: 24 * 1024,
  // Raised from 72 KiB when the oklch projection became real colour tokens rather
  // than a block of notation strings. It was previously quoted at roughly 6 KiB and
  // actually cost about 12, because it was published once per web adapter; it is now
  // one group of typed values, which is a third larger again but is a colour a token
  // tool can emit instead of a string it has to parse (C29). A restated colour is
  // what this budget normally refuses; the projection earns the exception because a
  // client cannot convert a hex to oklch correctly by hand. Lowered from 132 KiB
  // when the measured contrast pairs moved to their own address (C05, C22).
  // Raised to 96 KiB on 2026-12-11 at the owner's direction (plan 0004): the
  // starlight anchor, the sheen and lantern light jobs and the glow and lift
  // shadows are resolved once per profile, so tokens.json measured 86 302 B.
  tokensBytes: 96 * 1024,
  // Per-part payloads exist so an agent never reads another platform, and now also
  // never reads a profile, gradient or star layer that platform does not draw. That
  // promise only holds while a payload stays materially smaller than the union it was
  // carved out of, so each payload has its own budget. Raised from 56 to 60 KiB when
  // the oklch projection became typed colour tokens: the wrist payload fell by half
  // while the two web payloads, the ones that can emit oklch, grew by the difference
  // between a notation string and a colour token. This ceiling is set by the web
  // parts, which is the honest reading of a budget for the largest payload.
  // partTokensBytes was 124 KiB until the contrast pairs left it, which is exactly
  // the block it was carrying. Raised again from 60 to 64 KiB when a payload had to
  // carry the action gradient of C12 and the rim of C10: both are common rules, all
  // four parts inherit them, and a payload that filtered them out could not satisfy
  // the rules it inherits from the only document C22 tells it to read. The web page
  // is the largest payload at 59 215 B and sets this ceiling, so the raise is that
  // content and not padding.
  // Raised to 72 KiB on 2026-12-11 at the owner's direction (plan 0004): the
  // sheen and lantern light jobs and the glow and lift shadows belong to every
  // part that draws a crafted component, so the web page payload measured
  // 66 245 B. The wrist payload is unchanged.
  partTokensBytes: 72 * 1024,
  // Sized for the next rule, not for today's payload. It was set to the measured
  // size of the largest part — 51.1 KiB of a 52 KiB ceiling — which meant every
  // additional rule forced a raise, and a budget that must be raised on every
  // change is not a budget, it is a snapshot. The component registry consumed
  // that headroom rather than filling it: the shared state vocabulary grew from
  // eight states to the eleven the registry exposes, and the components section
  // now carries a generated component index. Neither is padding — the index is two
  // columns, and the parts, corner and motion detail a reader would want next to
  // it are published as per-part slices in components.json instead of repeated in
  // every rules payload. The headroom below is roughly three mobile rules again.
  //
  // Raised from 60 to 96 KiB on 2026-12-11 (plan 0003). Until then nothing
  // measured this budget, and 2.5.0 had outgrown it unseen: every part payload
  // carries the common foundations, which gained two sections (Words & pictures
  // and the living layer) and sixteen rules in this release, and the living
  // section carries six tables. The largest payload, web-app, measures 84 854 B.
  // Raised to 112 KiB on 2026-12-11 at the owner's direction (plan 0004): every
  // part carries the common craft section, its three tables and C42 to C44 with
  // P15, so web-app measured 102 985 B.
  partRulesBytes: 112 * 1024,
  // A complete pass reads every token, so the contrast matrix has to stay cheap per
  // measurement rather than merely cheap per byte over the wire. The file carries 19
  // semantic roles per profile and 212 measurements; the headroom is deliberately
  // thin so the next role added has to argue for the bytes.
  contrastPairBytes: 72 * 1024,
  // A motion port reads this document once per transition it implements, so it is
  // sized against what a port actually needs rather than against the token payloads:
  // seven motifs carrying their steps, tiers and three platform mappings, and a
  // parity fixture of 21 sampled values for each of the 15 published curves. The
  // sampled values are what make this expensive — they are 2.8 KiB of the file — and
  // they are the part that cannot be summarised, because matching them is how a port
  // proves it agrees. Measured at 23.2 KiB, so the headroom is roughly one motif: a
  // second choreography is a normal edit and doubling the set is not.
  //
  // Raised from 28 to 56 KiB on 2026-12-11 (plan 0003), when the set did double:
  // the living layer brings nine motifs, each with its steps, three tiers, three
  // platform mappings and the spring it runs on, for twenty in all. 46 127 B.
  //
  // Raised 56 to 60 KiB on 2026-12-20, when the set gained originBloom, the
  // hero's one entrance (C27, C31). The twenty earlier motifs had grown to fill
  // the 56 KiB, and the new motif's steps, tiers and platform mappings are 2.2
  // KiB of the 59 273 B measured: one motif of headroom again, as above.
  motionBytes: 60 * 1024,
  // The registry is references, so it is small where the token documents are not:
  // every entry is names and IDs rather than prose, and the treatments it points
  // at are already published in the rules. The per-part slices are id lists derived
  // from the entries, so a part that gains a component grows the union by one entry
  // and one line in a slice, never by a fourth copy of the registry.
  // Raised 20 to 24 KiB. The index now answers for all eleven states on all
  // seventeen components, which added 2.9 KiB of opt-out codes and 1.3 KiB of the
  // reason each code is defined. That is the whole point of the document: a
  // reader who cannot tell a component that deliberately has no `selected` from
  // one nobody has thought about has to read seventeen entries to find out. The
  // 20 KiB ceiling was set against 13 833 B with headroom for the next entry; the
  // entries did not grow, the coverage did.
  //
  // Raised from 24 to 32 KiB on 2026-12-11 (plan 0003): seven components carry
  // the living motifs, for twenty-four in all, each answering for all eleven
  // states. 28 226 B.
  //
  // Raised to 56 KiB on 2026-12-11 at the owner's direction (plan 0004): seven
  // crafted components join, for thirty-three, and every entry publishes its
  // craft, the layers it is built from and what each state moves, which is the
  // recipe a native renderer reads. 48 323 B.
  componentBytes: 56 * 1024,
  // The skill is the only thing an agent is expected to read start to finish, so it
  // has to stay a brief. Growing it toward the full specification would defeat the
  // reason it exists. This ceiling was raised three times for one reason: 20 to
  // 21 KiB when each platform line gained two per-part payload URLs, 21 to 22 KiB
  // for a line naming the contrast document, and 22 to 23 KiB when the canonical
  // origin moved to simt.space and every absolute URL it quoted grew two
  // characters. URLs and address guidance, never prose — so the mechanism is fixed
  // rather than the ceiling raised a fourth time: a rule ID now resolves at a single
  // address stated once, and one pattern line covers all four part payloads. The
  // brief quotes 11 absolute URLs where it used to quote 29, and 22 KiB is now too
  // small to hold it, which is the honest reading: the saving went into the two
  // descriptions a part payload needs to be self-explanatory, not into slack.
  //
  // Raised once more, to 24 KiB, for the one addition that is not an address: C31
  // makes a motif the only way to animate a state change, so a brief that omits the
  // rule sends an agent to invent a transition — the exact failure the document
  // exists to prevent. The addition is a numbers row and a fetch-when line, both
  // derived from the published values rather than typed, and both naming one
  // document the same way the contrast bullet does. It is content, not URL creep,
  // which is why the three previous raises were all about URLs and this one is
  // stated separately.
  //
  // The component index added a fourth numbers row and a fourth fetch-when
  // line, for the same reason: a brief that cannot tell an agent which rules apply
  // to the component in front of it sends it to guess. That is content again, and
  // it leaves 684 B under this ceiling — thin on purpose, because the next thing
  // that belongs in a brief should be argued here rather than absorbed by raising
  // a number nobody reads.
  //
  // Raised from 24 to 32 KiB on 2026-12-11 (plan 0003), and argued here as asked:
  // the living layer adds three failures generated interfaces will now make
  // (glass that loses its text, a local bounce, everything alive at once), four
  // numbers rows an agent would otherwise guess (spring settle times, material
  // tints against their floors, the aliveness budget, the haptic and sound
  // limits) and one fetch-when line for living.json. 29 499 B.
  skillBytes: 32 * 1024,
  // living.json carries the springs with their parity fixture, the materials with
  // measured floors, the senses, the form factors and a seed fixture of four
  // brand colours a port of the engine reproduces exactly. 33 935 B at 2.5.0.
  livingBytes: 40 * 1024,
};

/** This product's sections of /llms.txt. */
const previousBasePath = '/cosmos-design';

export const accessibility = {
  target: 'WCAG 2.2 AA on the web, with equivalent behaviour natively',
  brief: 'simt-design-skill.md',
};

export function createProduct(spec, { isLatest = false } = {}) {
  const { pages, release } = spec;
  const { COMPONENT_FAMILIES: galleryFamilies } = spec.components;
  const basePath = spec.basePath;
  const dirPrefix = basePath.replace(/^\//, '');
  const prefix = (path) => {
    if (!dirPrefix) return path;
    return path ? `${dirPrefix}/${path}` : dirPrefix;
  };
  const base = spec.release.base;
  const url = (path) => canonicalUrl(prefix(path));
  const partPages = pages.filter((page) => page.slug !== 'common');

  const routes = [
    {
      path: prefix(''),
      relativePath: '',
      markdown: prefix('specification.md'),
      label: 'Overview',
      updated: release.updated,
      summary:
        'One shared foundation and four platform parts. The four theme profiles are the single definition of a surface; Deep Space is the signature and Daylight, Astronomy red and Watch ambient are real, selectable adapters the documentation itself renders in.',
      inSitemap: true,
    },
    ...pages.map((p) => ({
      path: prefix(p.slug),
      relativePath: p.slug,
      markdown: prefix(`${p.slug}.md`),
      label: p.label,
      updated: release.updated,
      summary: p.description,
      inSitemap: true,
    })),
    {
      path: prefix('gallery'),
      relativePath: 'gallery',
      label: 'Gallery',
      updated: release.updated,
      summary:
        "Every component drawn from its own contract: the state matrix in the rule's own wording, the timing from the named motif, and the colours from the published tokens.",
      inSitemap: true,
    },
    ...galleryFamilies.map((family) => ({
      path: prefix(`gallery/${family.id}`),
      relativePath: `gallery/${family.id}`,
      label: `Gallery · ${family.label}`,
      updated: release.updated,
      summary: `The ${family.label.toLowerCase()} family, governed by ${family.rules.join(' and ')}, every component drawn from its registry entry.`,
      inSitemap: true,
    })),
    ...(spec.living
      ? [
          {
            path: prefix('lab'),
            relativePath: 'lab',
            label: 'Living lab',
            updated: release.updated,
            summary:
              'One brand seed themes a browser, a phone and a watch at once, with the springs, materials, haptics and earcons of the living layer running live.',
            inSitemap: true,
          },
        ]
      : []),
    ...(isLatest
      ? [
          {
            path: 'libraries',
            relativePath: 'libraries',
            label: 'Libraries',
            updated: authority.updated,
            summary:
              'Published SIMT UI libraries with package-owned preview manifests, live web playgrounds and native preview catalogs discovered from one registry.',
            inSitemap: true,
          },
          ...publishedLibraries.map((library) => ({
            path: library.route,
            relativePath: library.route,
            label: `Library · ${library.id}`,
            updated: authority.updated,
            summary: library.manifest.description,
            inSitemap: true,
          })),
          {
            path: 'font',
            relativePath: 'font',
            label: 'Simt Display and Simt Text',
            updated: authority.updated,
            summary:
              'Simt Display and Simt Text, the Latin and Arabic typefaces of SIMT for headings and body text: a type tester, their anatomy and character set, and the CDN links and downloads to use them.',
            inSitemap: true,
          },
          {
            path: 'icons',
            relativePath: 'icons',
            label: 'Icons',
            updated: authority.updated,
            summary:
              'SIMT Icons, one list of light line icons: each at rest, selected and with a status dot, as SVG, path data, JSON and one download.',
            inSitemap: true,
          },
        ]
      : []),
  ];

  const resources = [
    {
      id: 'manifest',
      path: prefix('manifest.json'),
      relativePath: 'manifest.json',
      label: 'Resource manifest',
      mediaType: 'application/json',
      description:
        'Version, authority, platform inheritance, stable section URLs and download links. Start here for automated implementation.',
    },
    {
      id: 'index',
      path: prefix('specification.json'),
      relativePath: 'specification.json',
      label: 'Specification index',
      mediaType: 'application/json',
      description:
        'The pages, their sections and the rule IDs in each. Read this first, then fetch only what the task needs.',
    },
    {
      id: 'rules',
      path: prefix('rules.json'),
      relativePath: 'rules.json',
      label: 'Normative rules',
      mediaType: 'application/json',
      description:
        'Every rule once, grouped by platform section, each with its normative level, requirement, acceptance criterion and canonical URL.',
    },
    {
      id: 'tokens',
      path: prefix('tokens.json'),
      relativePath: 'tokens.json',
      label: 'Typed design tokens',
      mediaType: 'application/json',
      description:
        'Self-contained typed base tokens plus the theme adapters, the per-platform geometry and easing mapping, and the address of the composited contrast measurements.',
    },
    {
      id: 'contrastPairs',
      path: prefix('contrast-pairs.json'),
      relativePath: 'contrast-pairs.json',
      label: 'Composited contrast',
      mediaType: 'application/json',
      description:
        'Measured composited contrast for every role pair in every theme profile, with the guidance for each pair. Fetch it when introducing a colour, pairing a translucent surface or checking a theme.',
    },
    {
      id: 'motion',
      path: prefix('motion.json'),
      relativePath: 'motion.json',
      label: 'Motion motifs',
      mediaType: 'application/json',
      description:
        'The named choreographies a state change animates with, each with its trigger, steps, allowed properties, duration, easing and per-tier and per-platform behaviour, plus the sampled curve values a native port reproduces. Fetch it when choosing a choreography, deciding between motion tiers or porting a transition to a native toolkit.',
    },
    {
      id: 'components',
      path: prefix('components.json'),
      relativePath: 'components.json',
      label: 'Component index',
      mediaType: 'application/json',
      description:
        'Rule IDs, theme roles, states, motifs and native counterparts per component, sliced by platform part.',
    },
    ...livingResources(spec, prefix),
    {
      id: 'css',
      path: prefix('tokens.css'),
      relativePath: 'tokens.css',
      label: 'Web token variables',
      mediaType: 'text/css',
      description: 'Scoped CSS custom properties, one set per theme profile, plus the brand anchors.',
    },
    {
      id: 'skill',
      path: prefix('simt-design-skill.md'),
      relativePath: 'simt-design-skill.md',
      label: 'Agent design skill',
      mediaType: 'text/markdown',
      description:
        'A short Markdown brief for an agent about to build or review a SIMT interface. Quoted from the specification source, so it cannot drift.',
    },
    {
      id: 'markdown',
      path: prefix('specification.md'),
      relativePath: 'specification.md',
      label: 'Complete plain-text specification',
      mediaType: 'text/markdown',
      description: 'The full readable contract in Markdown.',
    },
    {
      id: 'changelog',
      path: prefix('changelog.md'),
      relativePath: 'changelog.md',
      label: 'Release changelog',
      mediaType: 'text/markdown',
      description:
        'What each published specification version changed, newest first. The current version also states its own changes in specification.md.',
    },
    {
      id: 'schema',
      path: prefix('specification.schema.json'),
      relativePath: 'specification.schema.json',
      label: 'Specification schema',
      mediaType: 'application/json',
      description: 'JSON Schema for the index.',
    },
    {
      id: 'rulesSchema',
      path: prefix('rules.schema.json'),
      relativePath: 'rules.schema.json',
      label: 'Rules schema',
      mediaType: 'application/json',
      description: 'JSON Schema for the normative rules document.',
    },
    ...partPages.flatMap((part) => [
      {
        id: `${partSlug(part.slug)}Tokens`,
        label: `${part.label} tokens`,
        path: prefix(`${part.slug}/tokens.json`),
        relativePath: `${part.slug}/tokens.json`,
        mediaType: 'application/json',
        description: `The ${part.label} part's tokens: the common foundations plus only that platform's adapter, geometry and easing, so a ${part.label} build never reads the other three parts.`,
      },
      {
        id: `${partSlug(part.slug)}Rules`,
        label: `${part.label} rules`,
        path: prefix(`${part.slug}/rules.json`),
        relativePath: `${part.slug}/rules.json`,
        mediaType: 'application/json',
        description: `The rules the ${part.label} part inherits: the common rules plus only those that constrain it, each with its normative level, requirement and acceptance criterion.`,
      },
    ]),
    {
      id: 'releaseTemplate',
      path: prefix('release-template.json'),
      relativePath: 'release-template.json',
      label: 'Release record template',
      mediaType: 'application/json',
      description: 'Product, build, environment, applicable rules, evidence, dependencies and exceptions.',
    },
  ];

  const releases = [
    ...release.history.map((entry) => ({
      ...entry,
      majorVersion: majorVersion(entry.version),
      versionName: versionName(entry.version),
      summary: entry.summary || `${entry.notes?.length ?? 0} specification changes in ${entry.version}.`,
      url: canonicalUrl(`v/${entry.version}`),
      title: label,
    })),
    {
      version: release.version,
      majorVersion: release.majorVersion,
      versionName: release.versionName,
      updated: release.updated,
      summary: release.scope,
      url: base,
      title: label,
    },
  ].reverse();

  function llms() {
    const line = (r) => `- [${r.label}](${canonicalUrl(r.path ? `${r.path}/` : '')}): ${r.summary}`;
    const doc = (r) => `- [${r.label}](${canonicalUrl(r.path)}): ${r.description}`;
    return `## ${label} ${release.versionName} ${release.version}

${routes.map(line).join('\n')}

### Machine-readable resources

${resources.map(doc).join('\n')}`;
  }

  function agentEntries({ ruleCount, skillRuleIds: citedRuleIds = skillRuleIds }) {
    return [
      {
        identifier: 'urn:air:design.simt.app:design-skill',
        displayName: `SIMT Design ${release.versionName} skill`,
        type: AGENT_SKILL_MEDIA_TYPE,
        url: url('simt-design-skill.md'),
        description: `A short Markdown brief for an agent about to build or review a SIMT interface: the ${citedRuleIds.length} Design rules that generated interfaces break most often, the numbers it should not guess, how to read the theme adapters and contrast pairs, and the checks to run before claiming conformance. Every rule text and number is generated from the Design specification, so it cannot drift from it.`,
        tags: ['design-system', 'accessibility', 'implementation', 'design'],
        capabilities: ['design-review', 'ui-authoring', 'conformance-preparation'],
        representativeQueries: [
          'Which Design rules should an agent follow when building a SIMT interface?',
          'How do I choose accessible colors from the Design tokens?',
          'What are the Design touch-target and Web Vitals budgets?',
          'How should I implement the Design reduced-motion tiers?',
        ],
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updatedAt: `${release.updated}T00:00:00Z`,
      },
      {
        identifier: 'urn:air:design.simt.app:specification',
        displayName: `SIMT Design ${release.versionName} specification index`,
        type: 'application/json',
        url: url('specification.json'),
        description: `The machine-readable map of the Design specification: ${pages.length - 1} platform parts plus the common foundations, their sections, the ${ruleCount} normative rules in total, the metrics they constrain, the byte budget each published document is held to, and the provenance of the system. Rules, tokens and the JSON schemas are listed under resources.`,
        tags: ['design-system', 'specification', 'tokens', 'design'],
        capabilities: ['specification-lookup', 'rule-lookup', 'token-lookup'],
        representativeQueries: [
          'Which Design rule covers a given interface decision?',
          'What are the Design acceptance criteria for this rule ID?',
          'Which token publishes the value for this metric?',
        ],
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updatedAt: `${release.updated}T00:00:00Z`,
      },
    ];
  }

  function rewrites() {
    return [
      ...routes.flatMap((route) => {
        if (route.path === '') return ['/ /index.html 200'];
        const clean = `/${route.path}`;
        return [`${clean} ${clean}/index.html 200`, `${clean}/ ${clean}/index.html 200`];
      }),
      ...(isLatest ? webLibraries.flatMap(libraryPreviewRewrites) : []),
    ];
  }

  function redirects() {
    if (!isLatest) return [];
    return [
      `${previousBasePath} / 301`,
      `${previousBasePath}/* /:splat 301`,
      '/cosmos-design-skill.md /simt-design-skill.md 301',
      '/styles/cosmos-design.css /styles/site.css 301',
      '/assets/cosmos-design.js /assets/site.js 301',
      '/images/cosmos-design-system.png /images/simt-design-system.png 301',
      '/fonts/cosmos/* /fonts/:splat 301',
      ...versions.map((version) => `/v/${version}/cosmos-design-skill.md /v/${version}/simt-design-skill.md 301`),
    ];
  }

  function headerRules() {
    if (!isLatest) return [];
    const immutable = (days) => `Cache-Control: public, max-age=${60 * 60 * 24 * days}${days > 30 ? ', immutable' : ''}`;
    const served = (contentType) =>
      `Content-Type: ${contentType}; charset=utf-8\nCache-Control: public, max-age=0, must-revalidate\nX-Content-Type-Options: nosniff`;
    return [
      `/sky-hero.svg\n  ${immutable(7)}`,
      `/*.json\n  ${served('application/json')}`,
      `/*.md\n  ${served('text/markdown')}`,
      `/*.css\n  ${served('text/css')}`,
      `/*.mjs\n  ${served('text/javascript')}`,
      `/*.kt\n  ${served('text/plain')}`,
      `/*.api\n  ${served('text/plain')}`,
      `/libraries/*/captures/*.png\n  Content-Type: image/png\nCache-Control: public, max-age=0, must-revalidate\nX-Content-Type-Options: nosniff`,
      `/libraries/*/preview.manifest.js\n  ${served('text/javascript')}`,
    ];
  }

  return {
    slug,
    isLatest,
    spec,
    accessibility,
    label,
    summary: `The ${release.versionName} ${release.version} design contract for every SIMT product: one specification, five parts, and the machine-readable tokens, rules and agent brief derived from it.`,
    version: release.version,
    majorVersion: release.majorVersion,
    versionName: release.versionName,
    updated: release.updated,
    releases,
    base,
    basePath,
    previousBasePath,
    stylesheet: authority.stylesheet,
    routes,
    resources,
    fullTextResources: ['specification.md', 'simt-design-skill.md'],
    budgets,
    llms,
    agentEntries,
    rewrites,
    redirects,
    headerRules,
  };
}

const latestSpec = await loadSpec(latest, { origin: authority.origin, basePath: '' });
const versionedSpecs = await Promise.all(
  versions.map((v) => loadSpec(v, { origin: authority.origin, basePath: `/v/${v}` })),
);

const product = createProduct(latestSpec, { isLatest: true });
export const versionedProducts = versionedSpecs.map((s) => createProduct(s, { isLatest: false }));
export const products = [product, ...versionedProducts];
export const allRoutes = products.flatMap((p) => p.routes);

export default product;
export const productRouteUrl = (route) => (route.path ? canonicalUrl(route.path) : authority.origin);
export const productResourceUrl = (resource) => canonicalUrl(resource.path);
export function budgetOf(key) {
  if (key === undefined) return budgets;
  if (budgets[key] === undefined) throw new Error(`Design declares no ${key} budget`);
  return budgets[key];
}
