import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderFooter } from "@simt-dev/web-ui";

const options = {
  brand: '<a class="brand" href="/"><span class="brand__word">SIMT</span></a>',
  tagline: "Activities on a map.",
  navLabel: "Footer",
  brandLayout: "stacked",
  groups: [
    {
      title: "Product",
      links: [
        { href: "/app", label: "Open the app" },
        { href: "https://simt.space", label: "SIMT App", icon: '<span class="icon">→</span>' },
      ],
    },
  ],
  copyright: "© 2026 Quazar Media",
  company: { href: "https://simtx.saidelimam.com", label: "SimtX" },
  credit: {
    text: "Designed and built by",
    author: { href: "https://saidelimam.com", label: "Said Elimam", rel: "author" },
  },
  notes: ["No cookies.", "No trackers."],
};

describe("renderFooter", () => {
  it("renders the complete semantic footer", () => {
    const html = renderFooter(options);
    assert.match(html, /^<footer class="site-footer site-footer--stacked-brand">/);
    assert.match(html, /<nav class="site-footer__nav" aria-label="Footer">/);
    assert.match(html, /<h2 class="site-footer__title">Product<\/h2>/);
    assert.match(html, /<ul role="list">/);
    assert.match(html, /href="\/app">Open the app<\/a>/);
    assert.match(html, /<span class="icon">→<\/span>/);
    assert.match(html, /© 2026 Quazar Media · <a href="https:\/\/simtx\.saidelimam\.com"><bdi>SimtX<\/bdi><\/a>/);
    assert.match(html, /rel="author">Said Elimam<\/a>/);
    assert.equal((html.match(/class="site-footer__note"/g) ?? []).length, 2);
  });

  it("escapes text and attributes while preserving caller-owned markup", () => {
    const html = renderFooter({
      ...options,
      brandLayout: "inline",
      tagline: '<script>alert("x")</script>',
      navLabel: 'Footer & "more"',
      groups: [{ title: "<Universe>", links: [{ href: 'https://example.com/?a="b"&c=1', label: '<b>App</b>' }] }],
    });
    assert.match(html, /^<footer class="site-footer">/);
    assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
    assert.match(html, /aria-label="Footer &amp; &quot;more&quot;"/);
    assert.match(html, /<h2 class="site-footer__title">&lt;Universe&gt;<\/h2>/);
    assert.match(html, /href="https:\/\/example\.com\/\?a=&quot;b&quot;&amp;c=1">&lt;b&gt;App&lt;\/b&gt;/);
    assert.match(html, /<a class="brand"/);
  });

  it("rejects executable link schemes, including whitespace and control-character obfuscation", () => {
    for (const href of ["javascript:alert(1)", " javascript:alert(1)", "java\tscript:alert(1)", "\njavascript:alert(1)"]) {
      assert.throws(
        () => renderFooter({ ...options, groups: [{ title: "Product", links: [{ href, label: "App" }] }] }),
        /Unsupported footer link scheme: javascript|Footer link contains control characters/,
      );
    }
  });

  it("links back to English between the copyright and the credit", () => {
    const html = renderFooter({ ...options, englishHref: "/en/app" });
    assert.match(
      html,
      /<\/bdi><\/a><\/p>\s*<p class="site-footer__language" lang="en" dir="ltr">Wrong language\? <a href="\/en\/app" hreflang="en">Read this page in English<\/a><\/p>\s*<p>Designed and built by/,
    );
    assert.doesNotMatch(renderFooter(options), /site-footer__language|hreflang/);
  });

  it("escapes the English address and refuses an executable scheme", () => {
    const html = renderFooter({ ...options, englishHref: '/en?a="b"&c=1' });
    assert.match(html, /<a href="\/en\?a=&quot;b&quot;&amp;c=1" hreflang="en">/);
    assert.throws(
      () => renderFooter({ ...options, englishHref: "javascript:alert(1)" }),
      /Unsupported footer link scheme: javascript/,
    );
  });

  it("omits optional company, credit and note markup", () => {
    const html = renderFooter({
      ...options,
      brandLayout: "inline",
      company: undefined,
      credit: undefined,
      notes: [],
    });
    assert.doesNotMatch(html, /<bdi>|site-footer__note|rel="author"/);
  });
});
