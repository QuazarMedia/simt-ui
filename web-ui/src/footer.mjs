const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );

function safeHref(value) {
  const href = String(value);
  if (/[\u0000-\u001f\u007f]/.test(href)) {
    throw new Error("Footer link contains control characters");
  }
  const scheme = href.trimStart().match(/^([a-z][a-z\d+.-]*):/i)?.[1].toLowerCase();
  if (scheme && !["http", "https", "mailto", "tel"].includes(scheme)) {
    throw new Error(`Unsupported footer link scheme: ${scheme}`);
  }
  return escapeHtml(href);
}

function renderLink({ href, label, icon }) {
  return `<li><a href="${safeHref(href)}">${escapeHtml(label)}${icon ? ` ${icon}` : ""}</a></li>`;
}

export function renderFooter({
  brand,
  tagline,
  navLabel,
  groups,
  copyright,
  company,
  credit,
  notes = [],
  brandLayout = "inline",
}) {
  const groupsHtml = groups
    .map(
      ({ title, links }) => `<div>
          <h2 class="site-footer__title">${escapeHtml(title)}</h2>
          <ul role="list">
            ${links.map(renderLink).join("\n            ")}
          </ul>
        </div>`,
    )
    .join("\n        ");
  const companyHtml = company
    ? ` · <a href="${safeHref(company.href)}"><bdi>${escapeHtml(company.label)}</bdi></a>`
    : "";
  const author = credit?.author;
  const creditHtml = credit
    ? `<p>${escapeHtml(credit.text)}${
        author
          ? ` <a href="${safeHref(author.href)}"${
              author.rel ? ` rel="${escapeHtml(author.rel)}"` : ""
            }>${escapeHtml(author.label)}</a>`
          : ""
      }</p>`
    : "";
  const modifier = brandLayout === "stacked" ? " site-footer--stacked-brand" : "";

  return `<footer class="site-footer${modifier}">
  <div class="container">
    <div class="site-footer__top">
      <div class="site-footer__brand">
        ${brand}
        <p>${escapeHtml(tagline)}</p>
      </div>
      <nav class="site-footer__nav" aria-label="${escapeHtml(navLabel)}">
        ${groupsHtml}
      </nav>
    </div>
    <div class="site-footer__bottom">
      <p>${escapeHtml(copyright)}${companyHtml}</p>
      ${creditHtml}
    </div>
    ${notes.map((note) => `<p class="site-footer__note">${escapeHtml(note)}</p>`).join("\n    ")}
  </div>
</footer>`;
}
