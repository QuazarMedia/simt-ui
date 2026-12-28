import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import * as data from "@simt-dev/web-ui/icons";
import * as status from "@simt-dev/web-ui/icons/status";
import { statusIcon } from "../src/components/readings.mjs";
import { renderScrollToTop } from "../src/scroll-to-top.mjs";
import { renderSelect } from "../src/select.mjs";
import names from "../../simt-icons/names.json" with { type: "json" };
import { LINE, iconSvg as setSvg, icons } from "../../simt-icons/src/index.js";
import { OUTPUT, exportName, outputs, stale, write } from "../scripts/generate-icons.mjs";

const { iconElement, iconSvg, ...drawings } = data;
const inside = (markup) => markup.slice(markup.indexOf(">") + 1);

// Enough of a document to read back what was built in it.
function fakeDocument() {
  return {
    createElementNS(namespace, tag) {
      const attributes = new Map();
      const children = [];
      return {
        namespace,
        tag,
        attributes,
        children,
        textContent: "",
        setAttribute: (name, value) => attributes.set(name, String(value)),
        append: (...nodes) => children.push(...nodes),
      };
    },
  };
}

const escaped = (value) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const serialized = ({ namespace, tag, attributes, children, textContent }) => {
  const own = [...attributes].map(([name, value]) => ` ${name}="${escaped(value)}"`).join("");
  const root = tag === "svg" ? ` xmlns="${namespace}"` : "";
  const open = `<${tag}${root}${own}`;
  return tag === "svg" || tag === "title" ? `${open}>${escaped(textContent)}${children.map(serialized).join("")}</${tag}>` : `${open}/>`;
};

describe("generated icon modules", () => {
  it("hold every name of the set, in order, in both modules", () => {
    const expected = Object.keys(names).map(exportName).sort();
    assert.equal(new Set(expected).size, icons.length);
    assert.deepEqual(Object.keys(drawings).sort(), expected);
    assert.deepEqual(Object.keys(status).sort(), expected);
  });

  it("match what the set generates", () => {
    execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/generate-icons.mjs", import.meta.url)), "--check"]);
    assert.deepEqual(stale(OUTPUT), []);
  });

  it("are all named when they are missing", () => {
    const empty = mkdtempSync(join(tmpdir(), "simt-icons-"));
    try {
      assert.deepEqual(stale(empty).map(([path]) => path), [...outputs().keys()].map((file) => join(empty, file)));
    } finally {
      rmSync(empty, { recursive: true });
    }
  });

  it("are one for each drawing, which the index only re-exports", async () => {
    for (const [set, index] of [["data", drawings], ["status", status]]) {
      for (const { name } of icons) {
        const own = await import(`../src/icons/${set}/${name}.mjs`);
        assert.deepEqual(Object.keys(own), [exportName(name)], name);
        assert.equal(own[exportName(name)], index[exportName(name)], name);
      }
    }
  });

  it("leave no generated file behind, and no other file alone is taken", () => {
    const directory = mkdtempSync(join(tmpdir(), "simt-icons-"));
    try {
      write(directory);
      assert.deepEqual(stale(directory), []);
      const [header] = readFileSync(join(directory, "data.mjs"), "utf8").split("\n");
      const strays = ["data/renamed.mjs", "status/removed.mjs"].map((file) => join(directory, file));
      const own = join(directory, "data", "notes.mjs");
      for (const path of strays) writeFileSync(path, `${header}\nexport const renamed = {};\n`);
      writeFileSync(own, "export const notes = {};\n");
      assert.deepEqual(stale(directory), strays.map((path) => [path, null]));
      write(directory);
      assert.deepEqual(stale(directory), []);
      for (const path of strays) assert(!existsSync(path), path);
      assert(existsSync(own));
    } finally {
      rmSync(directory, { recursive: true });
    }
  });

  it("repeat nothing that selecting leaves as it was", () => {
    for (const { name, rest, selected } of icons) {
      const entry = drawings[exportName(name)];
      if (JSON.stringify(rest) === JSON.stringify(selected)) assert.equal(entry.selected, undefined, name);
      for (const path of entry.selected?.paths ?? []) assert(!entry.paths.includes(path), name);
    }
  });
});

describe("drawing an icon", () => {
  it("gives the shapes of the set for every icon and state", () => {
    for (const { name } of icons) {
      for (const selected of [false, true]) {
        const key = exportName(name);
        assert.equal(inside(iconSvg(data[key], { selected })), inside(setSvg(name, { selected })), name);
        assert.equal(inside(iconSvg(status[key], { selected, statusColor: "red" })), inside(setSvg(name, { selected, status: "red" })), name);
      }
    }
  });

  it("builds the element that the markup describes", () => {
    for (const icon of [data.arrowLeft, data.star, status.bell]) {
      const options = { size: 16, selected: true, title: "A <b>", className: 'x "y"', statusColor: "red" };
      const element = iconElement(fakeDocument(), icon, options);
      assert.equal(element.namespace, "http://www.w3.org/2000/svg");
      assert.equal(serialized(element), iconSvg(icon, options));
    }
  });

  it("draws in currentColor at the size asked for, with a heavier line below 20 px", () => {
    assert.match(iconSvg(data.search), /width="24" height="24" .*stroke="currentColor"/);
    assert.match(iconSvg(data.search, { size: 19 }), new RegExp(`stroke-width="${LINE.small}"`));
    assert.match(iconSvg(data.search, { size: 20 }), new RegExp(`stroke-width="${LINE.regular}"`));
  });

  it("is marked for a stylesheet to choose its line only when it is given no size", () => {
    for (const unsized of [iconSvg(data.search), iconSvg(data.search, { selected: true })]) assert.match(unsized, /data-simt-icon=""/);
    for (const size of [16, 24]) assert.doesNotMatch(iconSvg(data.search, { size }), /data-simt-icon/);
  });

  it("gives that line at no specificity, so any rule of an app wins", () => {
    const css = readFileSync(new URL(import.meta.resolve("@simt-dev/web-ui/icons.css")), "utf8");
    assert(css.includes("\n:where([data-simt-icon]) {\n  stroke-width: var(--simt-icon-stroke, var(--simt-icon-line));\n}"));
    // No other rule may set a line, which would not yield as easily.
    assert.equal(css.replace(/\/\*[\s\S]*?\*\//g, "").match(/stroke-width/g).length, 1);
  });

  it("gives a stylesheet the two lines of the set", () => {
    const css = readFileSync(new URL(import.meta.resolve("@simt-dev/web-ui/icons.css")), "utf8");
    assert.match(css, new RegExp(`--simt-icon-line: ${LINE.regular};`));
    assert.match(css, new RegExp(`--simt-icon-line-small: ${LINE.small};`));
  });

  it("is hidden from a reader unless it has a title", () => {
    const hidden = iconSvg(data.search);
    assert.match(hidden, /aria-hidden="true"/);
    assert.match(hidden, /focusable="false"/);
    assert.doesNotMatch(hidden, /role=|<title>/);
    const titled = iconSvg(data.search, { title: "Find" });
    assert.match(titled, /role="img"[^>]*><title>Find<\/title>/);
    assert.doesNotMatch(titled, /aria-hidden/);
  });

  it("says so when it is given no icon, as a misspelt name gives", () => {
    const missing = { name: "TypeError", message: /No icon was given.*exports of @simt-dev\/web-ui\/icons/ };
    assert.throws(() => iconSvg(data.arrowRihgt), missing);
    assert.throws(() => iconElement(fakeDocument(), data.arrowRihgt), missing);
  });

  it("escapes what a caller gives it", () => {
    const markup = iconSvg(data.search, { title: 'a <b> & "c"', className: 'x" onload="y' });
    assert.match(markup, /<title>a &lt;b&gt; &amp; &quot;c&quot;<\/title>/);
    assert.match(markup, /class="x&quot; onload=&quot;y"/);
    assert.doesNotMatch(iconSvg(data.search), /class=/);
  });

  it("marks only the icons that point somewhere", () => {
    assert.match(iconSvg(data.arrowLeft), /data-simt-mirror=""/);
    assert.doesNotMatch(iconSvg(data.search), /data-simt-mirror/);
    for (const { name, mirror } of icons) assert.equal(Boolean(drawings[exportName(name)].mirror), mirror, name);
  });

  it("flips a marked icon by the nearest dir attribute, in the same way in every sheet", () => {
    const sheet = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
    for (const [name, selector] of [["icons/icons.css", "[data-simt-mirror]"], ["styles.css", ".button .icon--flip[data-simt-mirror]"]]) {
      const css = sheet(name);
      assert(css.includes('[dir="ltr"] { --simt-icon-flip: 1; }\n[dir="rtl"] { --simt-icon-flip: -1; }'), name);
      assert(css.includes(`\n${selector} {\n  scale: var(--simt-icon-flip, 1) 1;\n}`), name);
      // A minifier rewrites :dir() into a list of languages, which is another rule.
      assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /:dir\(/, name);
    }
  });

  it("draws the dot only on a status icon, coloured by the caller or the stylesheet", () => {
    assert.doesNotMatch(iconSvg(data.bell, { statusColor: "red" }), /<circle/);
    assert.match(iconSvg(status.bell), /<circle cx="18.36" cy="5.64" r="2.25" fill="currentColor" stroke="none" data-simt-dot=""\/>/);
    const painted = iconSvg(status.bell, { statusColor: "red" });
    assert.match(painted, /<circle [^>]*fill="red"/);
    assert.doesNotMatch(painted, /data-simt-dot/);
  });
});

describe("the icons the components draw", () => {
  const root = new URL("../src/", import.meta.url);
  const components = readdirSync(root, { recursive: true })
    .filter((file) => file.endsWith(".mjs") && !file.startsWith("icons/"))
    .map((file) => readFileSync(new URL(file, root), "utf8"));

  it("come from no module that holds the whole set", () => {
    for (const source of components) assert.doesNotMatch(source, /icons\/(?:data|index|status)\.mjs/);
  });

  it("are the drawings of the set, at the size each is shown", () => {
    const options = [{ label: "One" }, { label: "Two" }];
    const many = renderSelect({ id: "p", options, chosen: [0] });
    assert(many.includes(iconSvg(data.close, { size: 18, className: "simt-select__remove" })));
    assert(many.includes(iconSvg(data.check, { size: 22, className: "simt-select__check" })));
    for (const [compact, size] of [[false, 20], [true, 18]]) {
      const one = renderSelect({ id: "s", multiple: false, compact, options });
      assert(one.includes(iconSvg(data.chevronDown, { size, className: "simt-select__chevron" })));
    }
    assert(renderScrollToTop({ label: "Top" }).includes(iconSvg(data.chevronUp, { size: 24 })));
    assert.equal(statusIcon("alert"), iconSvg(data.warning, { size: 18, className: "simt-status" }));
    assert.equal(statusIcon("check", ""), iconSvg(data.check, { size: 18 }));
    assert.equal(statusIcon("close", "simt-glyph", 20), iconSvg(data.close, { size: 20, className: "simt-glyph" }));
  });

  it("are never drawn as nothing for an unknown name", () => {
    for (const name of ["warning", "toString", undefined]) assert.throws(() => statusIcon(name), TypeError);
  });

  it("show the selected drawing of a control that is pressed, selected or current, else the resting one", () => {
    const css = readFileSync(new URL("icons/icons.css", root), "utf8");
    const chosen = ':is([aria-pressed="true"], [aria-selected="true"], [aria-current]:not([aria-current="false"]))';
    assert(css.includes(`\n${chosen} > .simt-icon--rest,\n:not(${chosen}) > .simt-icon--selected {\n  display: none;\n}`));
  });
});
