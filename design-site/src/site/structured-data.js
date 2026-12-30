// schema.org graphs for each kind of page. They describe the page and the
// Design version it belongs to; scripts/build.js decides which page gets which.

export function galleryGraph({ canonical, title, description, release, space, families, urlFor, breadcrumb }) {
  return [
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: release.updated,
      isPartOf: { '@id': `${release.base}#system` },
      mainEntity: { '@id': `${canonical}#guide` },
    },
    {
      '@type': 'CollectionPage',
      '@id': `${canonical}#guide`,
      name: title,
      description,
      datePublished: '2026-07-31',
      dateModified: release.updated,
      author: { '@type': 'Organization', name: 'SIMT', url: 'https://simt.space' },
      publisher: { '@type': 'Organization', name: space.name, url: `${space.origin}/` },
      isPartOf: { '@id': `${release.base}#system` },
      hasPart: families.map((family) => ({
        '@type': 'WebPageElement',
        name: family.label,
        url: urlFor(`gallery/${family.id}`),
      })),
    },
    {
      '@type': 'CreativeWork',
      '@id': `${release.base}#system`,
      name: `${space.name} ${release.versionName}`,
      alternateName: release.versionName,
      version: release.version,
      url: release.base,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: space.name, item: `${space.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'SIMT Design', item: release.base },
        ...breadcrumb.map((name, index) => ({
          '@type': 'ListItem',
          position: index + 3,
          name,
          item: index === 0 ? urlFor('gallery') : canonical,
        })),
        { '@type': 'ListItem', position: breadcrumb.length + 3, name: title, item: canonical },
      ],
    },
  ];
}

// The living lab: an interactive page of one release, so a WebPage whose main
// entity is the application it runs, inside the release's system.
export function labGraph({ canonical, title, description, release, space }) {
  return [
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: release.updated,
      isPartOf: { '@id': `${release.base}#system` },
      mainEntity: { '@id': `${canonical}#lab` },
    },
    {
      '@type': 'WebApplication',
      '@id': `${canonical}#lab`,
      name: title,
      description,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      dateModified: release.updated,
      publisher: { '@type': 'Organization', name: space.name, url: `${space.origin}/` },
      isPartOf: { '@id': `${release.base}#system` },
    },
    {
      '@type': 'CreativeWork',
      '@id': `${release.base}#system`,
      name: `${space.name} ${release.versionName}`,
      alternateName: release.versionName,
      version: release.version,
      url: release.base,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: space.name, item: `${space.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'SIMT Design', item: release.base },
        { '@type': 'ListItem', position: 3, name: title, item: canonical },
      ],
    },
  ];
}

export function libraryGraph({ canonical, title, description, release, space, overview, library, publishedLibraries, urlFor }) {
  return [
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: space.updated,
      isPartOf: { '@id': `${release.base}#system` },
      mainEntity: { '@id': `${canonical}#guide` },
    },
    {
      '@type': overview ? 'CollectionPage' : 'TechArticle',
      '@id': `${canonical}#guide`,
      name: title,
      description,
      datePublished: space.published,
      dateModified: space.updated,
      author: { '@type': 'Organization', name: 'SIMT', url: 'https://simt.space' },
      publisher: { '@type': 'Organization', name: space.name, url: `${space.origin}/` },
      isPartOf: { '@id': `${release.base}#system` },
      mainEntityOfPage: { '@id': `${canonical}#webpage` },
      ...(overview
        ? {
            hasPart: publishedLibraries.map((entry) => ({
              '@type': 'WebPage',
              name: entry.metadata.name,
              url: urlFor(entry.route),
            })),
          }
        : {
            version: library.metadata.version,
            proficiencyLevel: 'Implementation reference',
            hasPart: library.manifest.components.map((component) => ({
              '@type': 'WebPageElement',
              name: component.title,
              url: `${canonical}#component-${component.id}`,
            })),
          }),
    },
    {
      '@type': 'CreativeWork',
      '@id': `${release.base}#system`,
      name: `${space.name} ${release.versionName}`,
      alternateName: release.versionName,
      version: release.version,
      url: release.base,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: space.name, item: `${space.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'SIMT Design', item: release.base },
        { '@type': 'ListItem', position: 3, name: 'Libraries', item: urlFor('libraries') },
        ...(overview
          ? []
          : [{ '@type': 'ListItem', position: 4, name: library.metadata.name, item: canonical }]),
      ],
    },
  ];
}

export function documentGraph({ canonical, title, description, release, space, p, pages, faqs, urlFor }) {
  return [
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: release.updated,
      mainEntity: { '@id': `${canonical}#guide` },
      isPartOf: { '@id': `${release.base}#system` },
    },
    {
      '@type': 'TechArticle',
      '@id': `${canonical}#guide`,
      headline: title,
      description,
      version: release.version,
      datePublished: '2026-07-31',
      dateModified: release.updated,
      author: { '@type': 'Organization', name: 'SIMT', url: 'https://simt.space' },
      publisher: { '@type': 'Organization', name: space.name, url: `${space.origin}/` },
      inLanguage: 'en',
      mainEntityOfPage: { '@id': `${canonical}#webpage` },
      image: `${space.origin}/images/simt-design-system.png`,
      proficiencyLevel: 'Implementation reference',
      hasPart: (p ? p.sections : pages).map((x) => ({
        '@type': 'WebPageElement',
        name: x.title.replace('\n', ' '),
        url: p ? `${canonical}#${x.id}` : urlFor(x.slug),
      })),
    },
    {
      '@type': 'CreativeWork',
      '@id': `${release.base}#system`,
      name: `${space.name} ${release.versionName}`,
      alternateName: release.versionName,
      version: release.version,
      url: release.base,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: space.name, item: `${space.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'SIMT Design', item: release.base },
        ...(p ? [{ '@type': 'ListItem', position: 3, name: p.label, item: canonical }] : []),
      ],
    },
    ...(!p
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: faqs.map(([name, answer]) => ({
              '@type': 'Question',
              name,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          },
        ]
      : []),
  ];
}

// The release a standalone page belongs to, and the trail back to it.
const releaseSystem = ({ release, space }) => ({
  '@type': 'CreativeWork',
  '@id': `${release.base}#system`,
  name: `${space.name} ${release.versionName}`,
  alternateName: release.versionName,
  version: release.version,
  url: release.base,
});
const breadcrumbTo = ({ release, space, name, canonical }) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: space.name, item: `${space.origin}/` },
    { '@type': 'ListItem', position: 2, name: 'SIMT Design', item: release.base },
    { '@type': 'ListItem', position: 3, name, item: canonical },
  ],
});

export function iconsGraph({ canonical, title, description, release, space, set }) {
  return [
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: space.updated,
      isPartOf: { '@id': `${release.base}#system` },
      mainEntity: { '@id': `${canonical}#icons` },
    },
    releaseSystem({ release, space }),
    {
      '@type': 'CreativeWork',
      '@id': `${canonical}#icons`,
      genre: 'Icon set',
      name: 'SIMT Icons',
      description,
      version: set.version,
      license: 'https://www.apache.org/licenses/LICENSE-2.0',
      mainEntityOfPage: { '@id': `${canonical}#webpage` },
      associatedMedia: [
        { '@type': 'MediaObject', name: 'SIMT Icons archive', contentUrl: set.zipUrl, encodingFormat: 'application/zip' },
        { '@type': 'MediaObject', name: 'SIMT Icons as JSON', contentUrl: set.jsonUrl, encodingFormat: 'application/json' },
      ],
    },
    breadcrumbTo({ release, space, name: 'Icons', canonical }),
  ];
}

export function fontGraph({ canonical, title, description, release, space, name, manifests }) {
  const id = (manifest) => `${canonical}#${manifest.id}`;
  return [
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en',
      dateModified: space.updated,
      isPartOf: { '@id': `${release.base}#system` },
      mainEntity: manifests.map((manifest) => ({ '@id': id(manifest) })),
    },
    releaseSystem({ release, space }),
    ...manifests.map((manifest) => ({
      '@type': 'CreativeWork',
      '@id': id(manifest),
      genre: 'Typeface',
      name: manifest.family[0],
      description: 'A Latin and Arabic typeface on the theme of direction, compass and space.',
      version: manifest.version,
      author: { '@type': 'Person', name: 'Said Elimam', url: 'https://saidelimam.com' },
      license: 'https://openfontlicense.org',
      inLanguage: ['en', 'ar'],
      mainEntityOfPage: { '@id': `${canonical}#webpage` },
      associatedMedia: [
        { '@type': 'MediaObject', name: `${manifest.family[0]} family archive`, contentUrl: manifest.archive.url, encodingFormat: 'application/zip' },
        { '@type': 'MediaObject', name: `${manifest.family[0]} web stylesheet`, contentUrl: manifest.stylesheet, encodingFormat: 'text/css' },
      ],
    })),
    breadcrumbTo({ release, space, name, canonical }),
  ];
}
