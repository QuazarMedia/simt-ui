// What a consumer of web-ui's icons gets from its bundler and from React. The
// tools for both are installed here: web-ui itself has no dependencies.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { basename } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const webUi = fileURLToPath(new URL('../../web-ui', import.meta.url));
const installed = fileURLToPath(new URL('../node_modules', import.meta.url));
const require = createRequire(import.meta.url);

const bundle = async (contents, options) => {
  const result = await build({
    stdin: { contents, resolveDir: webUi },
    bundle: true,
    minify: true,
    format: 'esm',
    write: false,
    logLevel: 'silent',
    ...options,
  });
  return result.outputFiles[0].text;
};

const icons = await import('../../web-ui/src/icons/index.mjs');
const status = await import('../../web-ui/src/icons/status.mjs');
const { iconElement, iconSvg, ...drawings } = icons;
const paths = (icon) => [...icon.paths, ...(icon.dots ?? []), ...(icon.selected?.paths ?? []).filter((entry) => typeof entry === 'string')];
const othersIn = (code, own) =>
  Object.entries(drawings)
    .filter(([, icon]) => paths(icon).some((path) => !own.some((kept) => kept.includes(path)) && code.includes(path)))
    .map(([name]) => name);

test('a bundle of one icon holds that icon alone, under 3 KB', async () => {
  const code = await bundle("import { iconSvg, trash } from '@simt-dev/web-ui/icons'; console.log(iconSvg(trash));");
  for (const path of paths(drawings.trash)) assert(code.includes(path), path);
  assert.deepEqual(othersIn(code, paths(drawings.trash)), []);
  assert(Buffer.byteLength(code) < 3 * 1024, `${Buffer.byteLength(code)} B`);
});

test('a bundle of the main entry holds only the icons its components draw', async () => {
  const code = await bundle("export * from '@simt-dev/web-ui';");
  const drawn = ['check', 'chevronDown', 'chevronUp', 'close', 'warning'].flatMap((name) => paths(drawings[name]));
  for (const path of drawn) assert(code.includes(path), path);
  assert.deepEqual(othersIn(code, drawn), []);
});

// Two routes and what they share, as an app that is split by route builds them.
test('each route of a split app holds only the icons it draws', async () => {
  const routes = { first: ['trash', 'star'], second: ['bell', 'star'] };
  for (const [entry, set] of [['icons', drawings], ['icons/status', status]]) {
    const result = await build({
      entryPoints: Object.keys(routes).map((route) => ({ in: route, out: route })),
      plugins: [
        {
          name: 'routes',
          setup({ onResolve, onLoad }) {
            onResolve({ filter: /^(?:first|second)$/ }, ({ path }) => ({ path, namespace: 'route' }));
            onLoad({ filter: /./, namespace: 'route' }, ({ path }) => ({
              contents: `import { iconSvg } from '@simt-dev/web-ui/icons';
                import { ${routes[path]} } from '@simt-dev/web-ui/${entry}';
                console.log([${routes[path]}].map((icon) => iconSvg(icon)));`,
              resolveDir: webUi,
            }));
          },
        },
      ],
      bundle: true,
      splitting: true,
      minify: true,
      format: 'esm',
      outdir: 'out',
      write: false,
      logLevel: 'silent',
    });
    const chunks = result.outputFiles.map(({ path, text }) => [basename(path, '.js'), text]);
    const held = (code) => ['trash', 'star', 'bell'].filter((name) => paths(set[name]).some((path) => code.includes(path)));
    const of = Object.fromEntries(chunks.map(([chunk, code]) => [chunk in routes ? chunk : 'shared', held(code)]));
    assert.equal(chunks.length, 3, entry);
    assert.deepEqual(of, { first: ['trash'], second: ['bell'], shared: ['star'] }, entry);
    for (const [, code] of chunks) {
      assert.deepEqual(othersIn(code, ['trash', 'star', 'bell'].flatMap((name) => paths(set[name]))), [], entry);
    }
  }
});

// The component and React's server renderer, as one module run here.
async function react() {
  const code = await bundle(
    `export { SimtIcon } from '@simt-dev/web-ui/icons/react';
     export { createElement } from 'react';
     export { renderToStaticMarkup } from 'react-dom/server';`,
    { format: 'cjs', platform: 'node', minify: false, nodePaths: [installed] },
  );
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(require, module, module.exports);
  return module.exports;
}

const { SimtIcon, createElement, renderToStaticMarkup } = await react();
const render = (props) => renderToStaticMarkup(createElement(SimtIcon, props));
// React writes the root attributes in its own order and may close tags in full.
const read = (markup) => {
  const [, root, inside] = /^<svg([^>]*)>(.*)<\/svg>$/.exec(markup);
  return {
    root: Object.fromEntries([...root.matchAll(/ ([\w:-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
    inside: inside.replace(/><\/(?:path|circle)>/g, '/>'),
  };
};

test('SimtIcon draws what iconSvg draws, for every icon and state', (t) => {
  const complaints = t.mock.method(console, 'error', () => {});
  for (const [name, icon] of Object.entries(drawings)) {
    for (const selected of [false, true]) {
      for (const [drawn, options] of [[icon, { selected, size: 16 }], [status[name], { selected, statusColor: 'red' }]]) {
        assert.deepEqual(read(render({ icon: drawn, ...options })), read(iconSvg(drawn, options)), name);
      }
    }
  }
  assert.equal(complaints.mock.callCount(), 0);
});

test('SimtIcon is hidden unless it is named', () => {
  assert.equal(read(render({ icon: drawings.trash })).root['aria-hidden'], 'true');
  for (const props of [{ title: 'Delete' }, { 'aria-label': 'Delete' }, { 'aria-labelledby': 'delete' }]) {
    const { root } = read(render({ icon: drawings.trash, ...props }));
    assert.equal(root.role, 'img');
    assert.equal(root['aria-hidden'], undefined);
  }
  assert.match(render({ icon: drawings.trash, title: 'A <b>' }), /<title>A &lt;b&gt;<\/title>/);
});

test('SimtIcon says so when it is given no icon', () => {
  assert.throws(() => render({ icon: icons.arrowRihgt }), { name: 'TypeError', message: /No icon was given/ });
});

test('SimtIcon passes other SVG props and a ref through', () => {
  const { root } = read(render({ icon: drawings.arrowLeft, className: 'back', id: 'go', 'data-kind': 'nav', strokeWidth: 2 }));
  assert.equal(root.class, 'back');
  assert.equal(root.id, 'go');
  assert.equal(root['data-kind'], 'nav');
  assert.equal(root['stroke-width'], '2');
  assert.equal(root['data-simt-mirror'], '');
  const ref = () => {};
  assert.equal(SimtIcon({ icon: drawings.trash, ref }).props.ref, ref);
});
