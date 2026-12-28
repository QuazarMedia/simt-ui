// The one HTML escape every generator shares: text and attribute values in
// double quotes. Three identical copies of it used to live beside their callers.
export const esc = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// A code sample a reader can scroll and select, in the shared code style.
export const codeBlock = (code, label) =>
  `<pre class="library-code" tabindex="0" role="region" aria-label="${esc(label)}"><code>${esc(code)}</code></pre>`;

/** A code block with its Copy button, which stays hidden until script reveals it. */
export const copySnippet = (code, label) =>
  `<div class="snippet">${codeBlock(code, label)}<button type="button" class="pill pill-sm snippet-copy" data-copy="${esc(code)}" data-copy-label="${esc(label)}" hidden>Copy</button></div>`;

export const downGlyph = '<svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
