import { json } from './render.js';

// The living layer on the site (SIMT Design 2.5.0, plan 0003).
//
// An edition that publishes a living layer (spec.living) gets one more document,
// living.json, the material, spring and type variables appended to its
// tokens.css, a pointer from every token payload, and a line in the downloads
// and the page head. An edition without one publishes none of it, so an archived
// release never links a document it did not have.

export const LIVING_DOCUMENT = 'living.json';
const DOWNLOAD = ['The living layer', LIVING_DOCUMENT, 'JSON · springs, materials, haptics, earcons, form factors and the seed engine'];
const DESCRIPTION =
  'The living layer: seven springs with their settle times and a parity fixture, four materials with measured tint floors and backdrop clamps, depth planes, the haptic and earcon vocabulary, six form factors with their aliveness budgets, fluid type, and the seed engine that derives every profile from one brand colour.';

/** The downloads an edition lists: the published table, plus living.json where it exists. */
export const downloadsFor = (spec, downloads) => (spec.living ? [...downloads, DOWNLOAD] : downloads);

/** The head links an edition's pages carry for living.json. */
export const livingLinks = (spec) => (spec.living ? [['application/json', LIVING_DOCUMENT, 'The living layer']] : []);

/** The variables the living layer adds to tokens.css: springs, depth, fluid type and materials per profile. */
export const livingStyles = (spec) => (spec.living ? `\n${spec.living.livingCSS()}` : '');

/** The pointer a token payload carries, in the shape of the contrast and motion pointers beside it. */
export const livingPointer = (spec, base) =>
  spec.living
    ? { living: { $ref: `${base}/${LIVING_DOCUMENT}`, fetchWhen: spec.living.LIVING_FETCH_WHEN, $description: DESCRIPTION } }
    : {};

/** The generated files an edition adds: living.json, or nothing. */
export function livingFiles(spec, { productFile, release, space, versionTitle }) {
  if (!spec.living) return [];
  return [
    [
      productFile(LIVING_DOCUMENT),
      json({
        $description: `${space.name} ${versionTitle} ${DESCRIPTION.charAt(0).toLowerCase()}${DESCRIPTION.slice(1)}`,
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updated: release.updated,
        status: release.status,
        ...spec.living.livingDocument(),
      }),
    ],
  ];
}

/** The resource record the manifest and llms.txt publish for living.json. */
export const livingResources = (spec, prefix) =>
  spec.living
    ? [
        {
          id: 'living',
          path: prefix(LIVING_DOCUMENT),
          relativePath: LIVING_DOCUMENT,
          label: 'The living layer',
          mediaType: 'application/json',
          description: `${DESCRIPTION} Fetch it when you choose a spring, material, haptic or earcon, size ambient motion for a form factor, or theme a product from its brand colour.`,
        },
      ]
    : [];
