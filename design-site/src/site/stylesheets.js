// The site's styles are a core every route loads and feature sheets a route
// loads only when its body holds the feature, the same shape the client takes
// (client/site.js FEATURES). A sheet's hooks are class names: the generator links
// the sheet into a document whose markup carries one of them, and the verifier
// reads this table to budget each route and to fail on a sheet nobody loads.

export const CORE_SHEET = 'site';

export const STYLE_SHEETS = [
  // The overview and every part open on the same stage: hero, sky, status strip,
  // section headings and platform specimens.
  { name: 'stage', hooks: ['overview-hero', 'part-hero'] },
  { name: 'overview', hooks: ['overview-hero'] },
  { name: 'part', hooks: ['spec-content'] },
  // Component craft (plan 0004): web-ui's component sheets, before any page sheet
  // that places those components.
  { name: 'craft', hooks: ['simt-craft'] },
  {
    name: 'components',
    hooks: ['simt-field', 'simt-list', 'simt-row', 'simt-tablist', 'simt-disclosure', 'simt-palette', 'simt-card', 'simt-glass', 'simt-capsule', 'simt-dock', 'simt-marquee', 'simt-toast', 'simt-banner', 'simt-dialog', 'simt-sheet', 'simt-empty', 'simt-badge', 'simt-ticker', 'simt-complete', 'simt-reading'],
  },
  { name: 'instruments', hooks: ['simt-spine', 'simt-ribbon', 'simt-bearing'] },
  // Linked where a select is drawn in the page; client/site.js fetches it for the
  // header's two pickers once the page is idle.
  { name: 'select', hooks: ['simt-select'] },
  { name: 'gallery', hooks: ['gallery-hero'] },
  // The living lab, published by an edition with a living layer (plan 0003).
  { name: 'lab', hooks: ['lab-hero'] },
  // The Simt Font page: its specimens, tester and character set.
  { name: 'font', hooks: ['font-hero'] },
  // The Icons page: its list, its toolbar and the panel for one icon.
  { name: 'icons', hooks: ['icons-hero'] },
  // Fetched by client/palette.js on intent; no document links it.
  { name: 'palette', lazy: true },
];

export const sheetPath = (name) => `/styles/${name}.css`;

export const classesIn = (html) => new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap(([, value]) => value.split(/\s+/)));

/** The feature sheets a document's body asks for, in cascade order. */
export function sheetsFor(html) {
  const classes = classesIn(html);
  return STYLE_SHEETS.filter((sheet) => !sheet.lazy && sheet.hooks.some((hook) => classes.has(hook))).map((sheet) => sheet.name);
}
