// The specification parts under one tab: a button that opens an orbit map of
// them, the common foundations as the core and each platform a body on one
// orbit. The panel is a native popover of real links, so it opens, dismisses and
// reports itself expanded without script, and the top layer keeps it clear of
// the navigation strip's own scrolling.
import { esc } from './html.js';

const PANEL_ID = 'part-map';
const CORE_SLUG = 'common';
const RING = '<circle cx="20" cy="20" r="15"/>';

// Each part drawn in its own silhouette, on a 40 unit square.
const GLYPHS = {
  common: `${RING}<circle cx="20" cy="20" r="7" fill="currentColor"/>`,
  'web-page': '<rect x="3" y="7" width="34" height="26" rx="4"/><path d="M3 15h34M8 11h1M13 11h1"/>',
  'web-app': '<rect x="3" y="7" width="34" height="26" rx="4"/><path d="M14 7v26M7 13h3M7 18h3"/>',
  'mobile-app': '<rect x="11" y="3" width="18" height="34" rx="5"/><path d="M17 32h6"/>',
  'watch-app': '<path d="M14 11l2-8h8l2 8M14 29l2 8h8l2-8"/><circle cx="20" cy="20" r="11"/>',
};
const OVERVIEW_GLYPH = `${RING}<circle cx="20" cy="20" r="3" fill="currentColor"/>`;

// The orbit passes through the glyph centres of four equal columns; the sheet
// sets the inner two higher than the outer two to meet it.
const ARC =
  '<svg class="part-map-arc" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 80Q50-48 100 80" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/></svg>';

/**
 * The navigation's first item for the page at `slug` (null or absent on the
 * overview), over one release's `pages`. A slug that is neither is another tab's.
 */
export function partNav({ pages, slug, pathFor }) {
  for (const page of pages) {
    if (!GLYPHS[page.slug])
      throw new Error(`The specification publishes /${page.slug} and GLYPHS draws nothing for it in the part map`);
  }
  const current = slug ? pages.find((page) => page.slug === slug) : null;
  const location = !slug ? 'Overview' : current && `${current.number} ${esc(current.label)}`;
  const link = (target, glyph, label) =>
    `<a href="${pathFor(target)}"${(slug || null) === target ? ' aria-current="page"' : ''}><svg class="part-glyph" viewBox="0 0 40 40" width="40" height="40" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${glyph}</svg>${label}</a>`;
  const partLink = (page) => link(page.slug, GLYPHS[page.slug], `<span>${page.number}</span> ${esc(page.label)}`);
  const core = pages.filter((page) => page.slug === CORE_SLUG);
  const expressions = pages.filter((page) => page.slug !== CORE_SLUG);
  return `<button type="button" popovertarget="${PANEL_ID}"${location ? ' aria-current="true"' : ''}>Specification${location ? ` <span>${location}</span>` : ''}</button><div id="${PANEL_ID}" class="part-map" popover><div class="part-map-grid"><div><p>Common core</p>${link(null, OVERVIEW_GLYPH, 'Overview')}${core.map(partLink).join('')}</div><div><p>Four expressions</p><div class="part-map-field">${ARC}${expressions.map(partLink).join('')}</div></div></div></div>`;
}
