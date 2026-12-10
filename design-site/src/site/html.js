// The one HTML escape every generator shares: text and attribute values in
// double quotes. Three identical copies of it used to live beside their callers.
export const esc = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
