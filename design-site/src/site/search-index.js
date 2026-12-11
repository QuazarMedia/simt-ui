// The command palette's index (A14): every rule, section, part, gallery
// component, colour and gradient token and published document of one Design
// version, as site-relative links. Generated with the pages it points into, so
// an entry can never name an anchor the build did not write; verify.js resolves
// every one. The palette fetches it on first use only.

export const SEARCH_INDEX = 'search.json';

export function searchIndex({
  release,
  pages,
  pathFor,
  colors,
  cssRoleAliases,
  gradients,
  galleryFamilies,
  componentsForFamily,
  resources,
  changes,
  tombstones,
  since,
  basePath,
}) {
  const entries = [];
  for (const page of pages) {
    entries.push({ type: 'page', title: page.label, url: pathFor(page.slug), text: page.intro });
    for (const section of page.sections) {
      entries.push({
        type: 'section',
        title: section.title,
        url: `${pathFor(page.slug)}#${section.id}`,
        part: page.label,
        text: section.summary,
      });
      for (const rule of section.rules) {
        entries.push({
          type: 'rule',
          id: rule.id,
          title: rule.title,
          url: `${pathFor(page.slug)}#${rule.id.toLowerCase()}`,
          part: page.label,
          section: section.title,
          level: rule.level,
          ...(changes.has(rule.id) ? { change: changes.get(rule.id) } : {}),
          text: rule.requirement,
          acceptance: rule.acceptance,
        });
        // A retired ID still finds its address, which names its successor (C22).
        for (const stone of tombstones?.get(rule.id) ?? [])
          entries.push({
            type: 'rule',
            id: stone.id,
            title: stone.title,
            url: `${pathFor(page.slug)}#${stone.id.toLowerCase()}`,
            part: page.label,
            section: section.title,
            level: 'retired',
            ...(changes.has(stone.id) ? { change: changes.get(stone.id) } : {}),
            text: `Retired in ${stone.retiredIn} into ${stone.into}. ${stone.reason}`,
            acceptance: `Follow ${stone.into}.`,
          });
      }
    }
  }
  entries.push({ type: 'page', title: 'Component gallery', url: pathFor('gallery'), text: 'Every component with its state matrix, motion filmstrip and rules.' });
  for (const family of galleryFamilies) {
    for (const component of componentsForFamily(family.id)) {
      entries.push({
        type: 'component',
        title: component.name,
        url: `${pathFor(`gallery/${family.id}`)}#${component.id}`,
        part: family.label,
        text: `${component.rules.join(' ')} · ${component.states.join(', ')}`,
      });
    }
  }
  for (const [name, value, job] of colors) {
    const role = cssRoleAliases[name];
    entries.push({
      type: 'token',
      title: `--${name}`,
      value,
      copy: `var(--${name})`,
      text: `${job}${role ? ` · role ${role}` : ''}`,
    });
  }
  for (const gradient of gradients) {
    entries.push({
      type: 'token',
      title: `--gradient-${gradient.name}`,
      gradient: gradient.name,
      copy: `var(--gradient-${gradient.name})`,
      text: gradient.job,
    });
  }
  for (const [title, path, text] of resources) {
    entries.push({ type: 'resource', title, url: `${basePath}/${path}`, text });
  }
  return {
    version: release.version,
    edition: `${release.versionName} ${release.version}`,
    ...(since ? { since } : {}),
    entries,
  };
}
