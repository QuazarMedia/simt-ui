// The machine-readable documents of one product: tokens, rules, contrast
// pairs, components, motion, the manifest, both schemas and the release
// template, plus the per-part token and rule payloads. build.js renders the
// pages around them and writes every output.
import { json, tableFields } from '../src/site/render.js';
import { budgetOf } from '../src/site/product.js';
import { authority as space } from '../src/site/authority.js';
import { releaseTemplate, specificationSchemas } from '../src/site/schemas.js';
import { documentPointers } from '../src/site/pointers.js';

const CONTRAST_FETCH_WHEN = [
  'introducing a colour or gradient',
  'pairing a translucent, blurred or layered surface',
  'checking or changing a theme profile',
];

export function productDocuments(PRODUCT, { GALLERY_SLUG, GALLERY_FAMILIES, PROFILE_NAMES, PART_ADAPTERS, urlFor, productFile, versionTitle }) {
  const { spec } = PRODUCT;
  const {
    cssRolePrefix,
    cssThemeAttribute,
    defaultProfile,
    tokens,
    adapters,
    platformAdapters,
    partScope,
    partColorSpace,
    colourProjection,
    gradients,
    metrics,
    themeProfiles,
    themeColorTokens,
  } = spec.tokens;
  const { buildContrastPairs } = spec.contrast;
  const { pages, release, sources, provenance } = spec;
  const { starfieldTokens } = spec.starfield;
  const {
    durationFor,
    EASING_PURPOSES,
    easingFor,
    MOTION_DURATIONS,
    MOTION_FETCH_WHEN,
    MOTION_PROPERTIES,
    motionFixture,
    motionMotifs,
    motionParityAlgorithm,
  } = spec.motion;
  const {
    COMPONENT_LAYERS,
    COMPONENT_PARTS,
    COMPONENT_RADII,
    COMPONENTS_FETCH_WHEN,
    COMPONENT_STATES,
    NOT_APPLICABLE,
    componentApplicability,
    componentRegistry,
    componentsForFamily,
    motionRolesFor,
    PART_LABELS,
    THEME_ROLES,
  } = spec.components;

  const pointers = documentPointers(spec, release.base, { contrast: CONTRAST_FETCH_WHEN, motion: MOTION_FETCH_WHEN, components: COMPONENTS_FETCH_WHEN });
  const exportedTokens = {
    ...tokens,
    starfield: starfieldTokens(),
    adapters: themeColorTokens(),
    platformAdapters,
    projection: colourProjection(Object.keys(themeProfiles)),
    ...pointers,
    $extensions: {
      'app.simt.cosmos': {
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        defaultProfile,
        profiles: PROFILE_NAMES,
        cssThemeAttribute,
        cssRolePrefix,
        pairRatioField: '$value',
        pairGuidanceField: '$extensions.app.simt.cosmos',
      },
    },
  };
  const ruleSections = pages.flatMap((p) =>
    p.sections.map((s) => ({
      id: s.id,
      title: s.title,
      summary: s.summary,
      platform: p.slug,
      url: `${urlFor(p.slug)}#${s.id}`,
      ...tableFields(s),
      rules: s.rules.map((r) => ({ ...r, url: `${urlFor(p.slug)}#${r.id.toLowerCase()}` })),
    })),
  );
  const rules = {
    $schema: `${release.base}/rules.schema.json`,
    version: release.version,
    majorVersion: release.majorVersion,
    versionName: release.versionName,
    updated: release.updated,
    status: release.status,
    inheritance: 'Platform rules are additive to common; product safety, privacy and accessibility take precedence.',
    normativeLanguage: {
      must: 'Required for conformance.',
      should: 'Expected unless an explicit evidence-backed exception is recorded.',
      may: 'Optional within the common constraints.',
    },
    ruleCount: ruleSections.reduce((sum, s) => sum + s.rules.length, 0),
    sections: ruleSections,
  };
  const pageIndex = pages.map((p) => ({
    slug: p.slug,
    number: p.number,
    label: p.label,
    title: p.title,
    description: p.description,
    url: urlFor(p.slug),
    markdown: `${release.base}/${p.slug}.md`,
    ruleCount: p.sections.reduce((sum, s) => sum + s.rules.length, 0),
    sections: p.sections.map((s) => ({
      id: s.id,
      title: s.title,
      url: `${urlFor(p.slug)}#${s.id}`,
      ruleIds: s.rules.map((r) => r.id),
    })),
  }));
  const resources = Object.fromEntries(
    PRODUCT.resources.map((resource) => [resource.id, `${release.base}/${resource.relativePath}`]),
  );
  const specIndex = {
    $schema: `${release.base}/specification.schema.json`,
    ...release,
    notes: undefined,
    history: undefined,
    inheritance: 'Platform rules are additive to common; product safety, privacy and accessibility take precedence.',
    normativeLanguage: rules.normativeLanguage,
    metrics,
    budgets: budgetOf(),
    resources,
    ruleCount: rules.ruleCount,
    pages: pageIndex,
    provenance,
    sources,
  };
  const manifest = {
    name: `${PRODUCT.label} ${release.versionName}`,
    version: release.version,
    majorVersion: release.majorVersion,
    versionName: release.versionName,
    updated: release.updated,
    status: release.status,
    canonical: release.base,
    language: 'en',
    common: urlFor('common'),
    platforms: pages
      .filter((p) => p.slug !== 'common')
      .map((p) => ({
        id: p.slug,
        label: p.label,
        url: urlFor(p.slug),
        inherits: [urlFor('common')],
        markdown: `${release.base}/${p.slug}.md`,
        sections: p.sections.map((s) => ({ id: s.id, url: `${urlFor(p.slug)}#${s.id}` })),
      })),
    resources,
    gallery: {
      index: urlFor(GALLERY_SLUG),
      summary: 'Components and motion motifs shown as static state matrices, sliced by family.',
      families: GALLERY_FAMILIES.map((family) => ({
        id: family.id,
        label: family.label,
        url: urlFor(`gallery/${family.id}`),
        components: componentsForFamily(family.id).map((component) => component.id),
      })),
    },
    authority: specIndex.inheritance,
    implementationStatus: release.implementationStatus,
    provenance,
  };
  const { schema, rulesSchema } = specificationSchemas({
    release,
    pages,
    ruleSections,
    partSlugs: Object.keys(PART_ADAPTERS),
  });
  const partPayloads = pages
    .filter((p) => PART_ADAPTERS[p.slug])
    .map((p) => {
      const adapterKey = PART_ADAPTERS[p.slug];
      const adapter = platformAdapters[adapterKey];
      const scope = partScope[adapterKey];
      const colorSpace = partColorSpace[adapterKey];
      const keepGradient = (gradient) =>
        scope.gradients.includes(gradient.name) &&
        gradient.profiles.some((profile) => scope.profiles.includes(profile));
      const partTokens = {
        $description: `${space.name} ${versionTitle} tokens for the ${p.label} part: the common foundations, the ${p.label} mapping (platformAdapters.${adapterKey}), and only the ${scope.profiles.join(', ')} profile${scope.profiles.length === 1 ? '' : 's'} this part runs. The union of every adapter and profile is tokens.json.`,
        color: exportedTokens.color,
        gradient: Object.fromEntries(
          Object.entries(exportedTokens.gradient).filter(([name]) =>
            keepGradient(gradients.find((g) => g.name === name)),
          ),
        ),
        shadow: exportedTokens.shadow,
        space: exportedTokens.space,
        radius: exportedTokens.radius,
        motion: exportedTokens.motion,
        font: exportedTokens.font,
        layer: exportedTokens.layer,
        ...(scope.stars ? { starfield: exportedTokens.starfield } : {}),
        adapters: Object.fromEntries(
          Object.entries(exportedTokens.adapters).filter(([profile]) => scope.profiles.includes(profile)),
        ),
        platformAdapters: { $description: platformAdapters.$description, [adapterKey]: adapter },
        ...(colorSpace === 'oklch' ? { projection: colourProjection(scope.profiles) } : {}),
        ...pointers,
        $extensions: {
          'app.simt.cosmos': {
            document: {
              version: release.version,
              majorVersion: release.majorVersion,
              versionName: release.versionName,
              updated: release.updated,
              status: release.status,
            },
            part: { id: p.slug, label: p.label, adapter: adapterKey },
            scope: { ...scope, colorSpace, starfield: scope.stars },
          },
          ...exportedTokens.$extensions['app.simt.cosmos'],
        },
      };
      const sections = ruleSections.filter((s) => s.platform === 'common' || s.platform === p.slug);
      const partRules = {
        $schema: `${release.base}/rules.schema.json`,
        $description: `${space.name} ${versionTitle} rules for the ${p.label} part: the common foundations and this part's own sections. Every part is in rules.json.`,
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updated: release.updated,
        status: release.status,
        platform: { id: p.slug, label: p.label },
        inheritance: rules.inheritance,
        normativeLanguage: rules.normativeLanguage,
        ruleCount: sections.reduce((sum, s) => sum + s.rules.length, 0),
        sections,
      };
      return {
        slug: p.slug,
        label: p.label,
        adapter: adapterKey,
        scope,
        colorSpace,
        tokens: partTokens,
        rules: partRules,
        tokensPath: productFile(`${p.slug}/tokens.json`),
        rulesPath: productFile(`${p.slug}/rules.json`),
      };
    });

  const common = pages.find((p) => p.slug === 'common');
  manifest.foundation = {
    id: common.slug,
    url: urlFor(common.slug),
    markdown: `${release.base}/common.md`,
    ruleIds: common.sections.flatMap((s) => s.rules.map((r) => r.id)),
    sections: common.sections.map((s) => ({ id: s.id, url: `${urlFor(common.slug)}#${s.id}` })),
  };
  manifest.ruleCount = pages.reduce((sum, p) => sum + p.sections.reduce((n, s) => n + s.rules.length, 0), 0);
  manifest.platforms.forEach((p) => {
    p.ruleIds = pages.find((source) => source.slug === p.id).sections.flatMap((s) => s.rules.map((r) => r.id));
  });
  for (const payload of partPayloads) {
    const entry = manifest.platforms.find((p) => p.id === payload.slug);
    entry.adapter = payload.adapter;
    entry.tokens = `${release.base}/${payload.slug}/tokens.json`;
    entry.rules = `${release.base}/${payload.slug}/rules.json`;
    const index = specIndex.pages.find((p) => p.slug === payload.slug);
    index.tokens = entry.tokens;
    index.rules = entry.rules;
  }
  const template = releaseTemplate(release);
  const files = [
    [
      productFile('tokens.json'),
      json({
        $description: `${space.name} ${versionTitle} base tokens, theme adapters and contrast pairs`,
        ...exportedTokens,
      }),
    ],
    [
      productFile('rules.json'),
      json({
        $description: `${space.name} ${versionTitle} normative rules with acceptance criteria, grouped by platform section`,
        ...rules,
      }),
    ],
    [
      productFile('contrast-pairs.json'),
      json({
        $description: `${space.name} ${versionTitle} composited contrast for every role pair in every theme profile`,
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updated: release.updated,
        status: release.status,
        ratioField: '$value',
        guidanceField: '$extensions.app.simt.cosmos',
        fetchWhen: CONTRAST_FETCH_WHEN,
        profiles: Object.keys(adapters),
        contrastPairs: buildContrastPairs(adapters),
      }),
    ],
    [
      productFile('components.json'),
      json({
        $description: `${space.name} ${versionTitle} component index: for every component the rules it inherits, the theme roles, layer and corner role it consumes, the states it can be in, the motif that animates it and the counterpart that already exists in each product. References only — every treatment stays in the rules the entries name. Sliced by platform part under parts.`,
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updated: release.updated,
        status: release.status,
        fetchWhen: COMPONENTS_FETCH_WHEN,
        referencesOnly: true,
        roles: { theme: THEME_ROLES, layer: COMPONENT_LAYERS, radius: COMPONENT_RADII },
        states: COMPONENT_STATES,
        notApplicable: NOT_APPLICABLE,
        parts: Object.fromEntries(
          COMPONENT_PARTS.map((part) => [
            part,
            {
              label: PART_LABELS[part],
              components: componentRegistry
                .filter((component) => component.parts.includes(part))
                .map((component) => component.id),
            },
          ]),
        ),
        components: componentRegistry.map((component) => ({
          ...component,
          timing: motionRolesFor(component),
          notApplicable: componentApplicability[component.id],
        })),
      }),
    ],
    [
      productFile('motion.json'),
      json({
        $description: `${space.name} ${versionTitle} named motion motifs: the trigger, steps, allowed properties, duration, easing and per-tier and per-platform behaviour of every state change the system animates, with the sampled curve values a native port reproduces.`,
        version: release.version,
        majorVersion: release.majorVersion,
        versionName: release.versionName,
        updated: release.updated,
        status: release.status,
        fetchWhen: MOTION_FETCH_WHEN,
        properties: MOTION_PROPERTIES,
        durations: Object.fromEntries(MOTION_DURATIONS.map((role) => [role, durationFor('webPage', role)])),
        easingPurposes: Object.fromEntries(
          Object.entries(EASING_PURPOSES).map(([purpose, { label, keys }]) => [
            purpose,
            { label, web: easingFor('webPage', purpose), native: easingFor('android', purpose) },
          ]),
        ),
        tiers: ['full', 'reduced', 'static'],
        motifs: motionMotifs,
        parityFixture: { algorithm: motionParityAlgorithm, ...motionFixture() },
      }),
    ],
    [productFile('manifest.json'), json(manifest)],
    [productFile('specification.schema.json'), json(schema)],
    [productFile('rules.schema.json'), json(rulesSchema)],
    [productFile('release-template.json'), json(template)],
  ];
  return { rules, specIndex, partPayloads, files };
}
