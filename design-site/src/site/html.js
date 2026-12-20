// The one HTML escape every generator shares: text and attribute values in
// double quotes. Three identical copies of it used to live beside their callers.
export const esc = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// A code sample a reader can scroll and select, in the shared code style.
export const codeBlock = (code, label) =>
  `<pre class="library-code" tabindex="0" role="region" aria-label="${esc(label)}"><code>${esc(code)}</code></pre>`;
