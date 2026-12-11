// The JSON Schemas and the release-record template a Design version publishes.
// They are pure functions of the release and its pages, so they live apart from
// the page renderer in scripts/build.js.

export function specificationSchemas({ release, pages, ruleSections, partSlugs }) {
  const ruleDef = {
    type: 'object',
    additionalProperties: false,
    required: ['id', 'title', 'level', 'requirement', 'acceptance'],
    properties: {
      id: { type: 'string', pattern: '^[CPAMW][0-9]{2}$' },
      title: { type: 'string', minLength: 1 },
      level: { enum: ['must', 'should', 'may'] },
      requirement: { type: 'string', minLength: 1 },
      acceptance: { type: 'string', minLength: 1 },
    },
  };
  const draft = 'https://json-schema.org/draft/2020-12/schema';
  const schema = {
    $schema: draft,
    $id: `${release.base}/specification.schema.json`,
    title: 'Design specification index',
    description:
      'The map of the Design specification: pages, sections and the rule IDs in each. Rule prose lives in rules.json and tokens in tokens.json; both are listed in resources.',
    type: 'object',
    required: [
      'version',
      'majorVersion',
      'versionName',
      'updated',
      'status',
      'implementationStatus',
      'releaseNotes',
      'resources',
      'ruleCount',
      'metrics',
      'budgets',
      'pages',
      'sources',
      'provenance',
    ],
    properties: {
      version: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
      majorVersion: { const: release.majorVersion },
      versionName: { const: release.versionName },
      updated: { type: 'string', format: 'date' },
      status: { const: release.status },
      // A release that keeps a revisions record names each rule it rewrote and
      // whether the change was editorial or normative (S04). Earlier releases
      // publish none, and their schema does not describe one.
      ...(release.revisions
        ? {
            revisions: {
              type: 'object',
              propertyNames: { pattern: '^[CPAMW][0-9]{2}$' },
              additionalProperties: { enum: ['editorial', 'normative'] },
            },
          }
        : {}),
      // Every rule a release has retired, with the rule that now holds its
      // requirement (C22, R01). The record is cumulative.
      ...(release.retired
        ? {
            retired: {
              type: 'object',
              propertyNames: { pattern: '^[CPAMW][0-9]{2}$' },
              additionalProperties: {
                type: 'object',
                required: ['title', 'into', 'retiredIn', 'reason'],
                additionalProperties: false,
                properties: {
                  title: { type: 'string', minLength: 1 },
                  into: { type: 'string', pattern: '^[CPAMW][0-9]{2}$' },
                  retiredIn: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
                  reason: { type: 'string', minLength: 1 },
                },
              },
            },
          }
        : {}),
      normativeLanguage: { type: 'object' },
      resources: {
        type: 'object',
        required: ['rules', 'tokens'],
        additionalProperties: { type: 'string', format: 'uri' },
      },
      ruleCount: { type: 'integer', minimum: 1 },
      pages: {
        type: 'array',
        minItems: pages.length,
        maxItems: pages.length,
        items: {
          type: 'object',
          required: ['slug', 'label', 'description', 'url', 'ruleCount', 'sections'],
          properties: {
            slug: { enum: pages.map((p) => p.slug) },
            sections: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['id', 'title', 'url', 'ruleIds'],
                properties: {
                  id: { type: 'string', pattern: '^[a-z][a-z0-9-]*$' },
                  ruleIds: {
                    type: 'array',
                    minItems: 1,
                    items: { $ref: `${release.base}/rules.schema.json#/$defs/ruleId` },
                  },
                },
              },
            },
          },
        },
      },
      metrics: { type: 'object' },
      releaseNotes: {
        type: 'object',
        required: ['document', 'current', 'versions', 'count'],
        properties: {
          document: { type: 'string', format: 'uri' },
          current: { type: 'string' },
          versions: { type: 'array', minItems: 1, items: { type: 'string' } },
          count: { type: 'integer', minimum: 1 },
        },
      },
      budgets: { type: 'object', additionalProperties: { type: 'integer', minimum: 1 } },
      sources: { type: 'array' },
      provenance: { type: 'array' },
    },
  };
  const ruleScopes = [
    { id: null, sections: ruleSections },
    ...pages
      .filter((p) => partSlugs.includes(p.slug))
      .map((p) => ({
        id: p.slug,
        sections: ruleSections.filter((s) => s.platform === 'common' || s.platform === p.slug),
      })),
  ];
  const rulesSchema = {
    $schema: draft,
    $id: `${release.base}/rules.schema.json`,
    title: 'Design rules',
    description: 'Every normative Design rule with its acceptance criterion, grouped by platform section.',
    type: 'object',
    required: ['version', 'majorVersion', 'versionName', 'updated', 'status', 'ruleCount', 'sections'],
    properties: {
      version: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
      majorVersion: { const: release.majorVersion },
      versionName: { const: release.versionName },
      updated: { type: 'string', format: 'date' },
      status: { const: release.status },
      normativeLanguage: { type: 'object' },
      ruleCount: { type: 'integer', minimum: 1 },
      platform: {
        type: 'object',
        required: ['id', 'label'],
        properties: {
          id: { enum: ruleScopes.filter((scope) => scope.id).map((scope) => scope.id) },
          label: { type: 'string', minLength: 1 },
        },
      },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'title', 'platform', 'url', 'rules'],
          properties: {
            id: { type: 'string', pattern: '^[a-z][a-z0-9-]*$' },
            platform: { enum: pages.map((p) => p.slug) },
            table: { type: 'object' },
            tables: { type: 'array', minItems: 1, items: { type: 'object' } },
            rules: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ruleDef.required,
                properties: { ...ruleDef.properties, url: { type: 'string', format: 'uri' } },
              },
            },
          },
        },
      },
    },
    oneOf: ruleScopes.map(({ id, sections }) => ({
      ...(id ? { required: ['platform'] } : { not: { required: ['platform'] } }),
      properties: {
        ...(id ? { platform: { type: 'object', properties: { id: { const: id } } } } : {}),
        sections: {
          type: 'array',
          minItems: sections.length,
          maxItems: sections.length,
          allOf: sections.map((section) => ({
            contains: {
              type: 'object',
              required: ['id', 'platform'],
              properties: { id: { const: section.id }, platform: { const: section.platform } },
            },
            minContains: 1,
            maxContains: 1,
          })),
        },
      },
    })),
    $defs: { ruleId: { type: 'string', pattern: '^[CPAMW][0-9]{2}$' } },
  };
  return { schema, rulesSchema };
}

export function releaseTemplate(release) {
  return {
    specificationVersion: release.version,
    specificationMajorVersion: release.majorVersion,
    specificationVersionName: release.versionName,
    product: '',
    build: '',
    owner: '',
    platform: '',
    status: 'pending',
    environment: {
      device: '',
      browserOrOS: '',
      viewportOrWindow: '',
      locale: '',
      input: '',
      motion: '',
      theme: '',
      network: '',
    },
    applicableRuleIds: [],
    evidence: { screenshots: [], accessibility: [], performance: [], stateJourneys: [] },
    contractDependencies: [],
    exceptions: [],
    acceptanceDate: null,
  };
}
