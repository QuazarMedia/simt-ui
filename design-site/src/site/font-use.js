import { copySnippet, downGlyph as down, esc } from './html.js';
import { byWeight, cssFamily, fileName, fileSize as size, section } from './font-families.js';

// Every way to use the families: from the CDN and as files to download, each
// family from its own stylesheet, manifest and archive.

const step = (n, title, text, code, label) => `<li><span class="font-step-number">${n}</span><div><h3>${title}</h3><p>${text}</p>${copySnippet(code, label)}</div></li>`;

function urlTable({ name, manifest, faces, local }) {
  const rows = [
    ['Stylesheet', manifest.stylesheet, 'Every @font-face rule of the family. Revalidated on each request, so a release reaches you at once.'],
    ['Manifest', new URL('font.json', manifest.stylesheet).href, 'Family, version, faces, URLs, sizes and SHA-256 hashes, as JSON.'],
    ...faces.flatMap((face) =>
      face.files.flatMap((file) => [
        [`${face.subfamily} ${file.format.toUpperCase()}`, file.url, `${size(file.bytes)} · content-addressed, cached for a year. Pin this URL to freeze a version.`],
        [`${face.subfamily} ${file.format.toUpperCase()}, latest`, file.alias, `${size(file.bytes)} · always the current release, cached for a day.`],
      ]),
    ),
    ['License', manifest.license, 'SIL Open Font License 1.1.'],
  ];
  return `<details class="font-fold"><summary>Every URL of ${esc(name)} ${esc(manifest.version)}</summary><div class="font-url-table table-scroll" tabindex="0" role="region" aria-label="${esc(`Every CDN URL of ${name}`)}"><table><thead><tr><th scope="col">File</th><th scope="col">URL</th><th scope="col">Notes</th></tr></thead><tbody>${rows.map(([file, url, note]) => `<tr><th scope="row">${esc(file)}</th><td><a href="${esc(local(url))}"><code>${esc(url)}</code></a></td><td>${esc(note)}</td></tr>`).join('')}</tbody></table></div></details>`;
}

export function cdnSection(families) {
  const pair = families.filter((font) => !font.earlier);
  const [display, text] = pair;
  const links = pair.map(({ manifest }) => `<link rel="stylesheet" href="${manifest.stylesheet}">`).join('\n');
  const weights = pair.map(({ name, faces }) => `${name}: ${faces.map((face) => `${face.subfamily} ${face.weight}`).join(', ')}.`).join('\n   ');
  const css = `body {\n  font-family: ${cssFamily(text.name)};\n}\n\nh1,\nh2 {\n  font-family: ${cssFamily(display.name)};\n}\n\n/* ${weights}\n   A heading under about 24 px stays in ${text.name}. */`;
  const host = new URL(display.manifest.stylesheet).host;
  return section({
    id: 'cdn',
    className: 'font-cdn',
    eyebrow: 'USE IT FROM THE CDN',
    title: 'Two links, nothing to host.',
    lede: `The files are served from ${esc(host)} to any origin, with CORS open and the font files cached as long as they stay the same. This page loads them exactly this way.`,
    body: `<ol class="font-steps">${step('01', 'Link the two stylesheets', 'In the <code>&lt;head&gt;</code> of your page. Each one declares only its own family.', links, 'Stylesheet links')}${step('02', 'Name the families', 'Headings in one, everything else in the other. Each family holds both scripts, so Arabic needs no further font.', css, 'CSS font-family')}</ol><div class="font-urls">${families.map(urlTable).join('')}<p><a href="${esc(display.local(new URL('../index.json', display.manifest.stylesheet).href))}">Every font this CDN publishes, as JSON</a></p></div>`,
  });
}

function familyDownload({ id, name, manifest, faces, local }) {
  const desktop = [...manifest.desktop].sort(byWeight);
  const web = faces.flatMap((face) => face.files.map((file) => ({ face, file })));
  const card = (href, title, detail) => `<li><a href="${esc(local(href))}" download><span class="download-title">${esc(title)}</span><span class="download-detail">${esc(detail)}</span>${down}</a></li>`;
  const selfHost = web
    .map(({ face, file }) => `@font-face {\n  font-family: "${face.family}";\n  src: url("/fonts/${fileName(file.alias)}") format("${file.format}");\n  font-weight: ${face.weight};\n  font-style: ${face.style};\n  font-display: swap;\n}`)
    .join('\n\n');
  return `<div class="download-family" id="download-${id}"><h3>${esc(name)}</h3><div class="font-archive-row simt-craft"><a class="simt-action simt-action--secondary" href="${esc(local(manifest.archive.url))}" download><span class="simt-label">Download ${esc(name)}</span>${down}</a><p>ZIP · ${size(manifest.archive.bytes)} · ${manifest.desktop.length + web.length} fonts and the license</p></div><details class="font-fold"><summary>${esc(name)}: single files and self-hosting</summary><div class="download-groups"><div><h4>Desktop</h4><p>Open a file and choose Install.</p><ul class="download-list">${desktop.map((file) => card(file.url, `${name} ${file.subfamily}`, `TTF · ${size(file.bytes)}`)).join('')}</ul></div><div><h4>Web</h4><p>Put these beside your site and point an @font-face at them.</p><ul class="download-list">${web.map(({ face, file }) => card(file.alias, `${face.family} ${face.subfamily}`, `${file.format.toUpperCase()} · ${size(file.bytes)}`)).join('')}</ul></div></div><div class="font-self-host"><h4>Self-hosting</h4><p>With the web fonts saved under <code>/fonts/</code> on your own site:</p>${copySnippet(selfHost, `Self-hosted @font-face rules of ${name}`)}</div></details></div>`;
}

export function downloadSection(families) {
  return section({
    id: 'download',
    className: 'font-download',
    eyebrow: 'DOWNLOAD',
    title: 'Take the files with you.',
    lede: 'Install the TrueType files on a computer for documents and design tools, or host the web fonts yourself. Each family has its own archive with both and the license.',
    body: families.map(familyDownload).join(''),
  });
}

export function licenseSection(families) {
  const names = families.map(({ name, manifest }) => `${esc(name)} ${esc(manifest.version)}`).join(', ');
  const [{ manifest, local }] = families;
  return `<section class="showcase-section font-license" id="license" aria-labelledby="license-title"><p class="eyebrow">LICENSE</p><h2 id="license-title">Free to use, change and share.</h2><p>${names}: each is licensed under the SIL Open Font License 1.1. Use them in any project, commercial included, embed them, and modify them. Ship the license with the fonts, and do not sell the fonts on their own. No reserved font name is set, so a modified version may keep the name if it says that it is modified.</p><p class="font-credit">Designed by <a href="https://saidelimam.com">Said Elimam</a> · <a href="${esc(local(manifest.license))}">Read the license <span aria-hidden="true">↗</span></a></p></section>`;
}
