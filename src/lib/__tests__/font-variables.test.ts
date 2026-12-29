import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { FONT_CLASS, PRELOADED_FONTS } from "../fonts.ts";

// Tailwind resolves --default-font-family and the --font-* theme variables on
// <html>, so the font variables (Geist, Kalam, Noto Sans Thai) and the
// Thai remap class must be set there. On <body> they are undefined where they
// are read and the whole site falls back to the browser's system font.
const root = path.resolve(import.meta.dirname, "../../..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const layout = read("src/app/[locale]/layout.tsx");
const css = read("src/app/fonts.css");

const tag = (name: string) => {
  const start = layout.indexOf(`<${name}`);
  assert.ok(start >= 0, `<${name}> not found in layout`);
  return layout.slice(start, layout.indexOf(">\n", start) + 1);
};

describe("font variables", () => {
  it("are set on <html>, not <body>", () => {
    assert.match(tag("html"), /\$\{FONT_CLASS\}/);
    assert.doesNotMatch(tag("body"), /FONT_CLASS/);
    const vars = css.slice(css.indexOf(`.${FONT_CLASS} {`));
    for (const name of ["--font-geist-sans", "--font-geist-mono", "--font-thai", "--font-kalam"]) {
      assert.ok(vars.includes(`${name}: "`), name);
    }
  });

  it("Thai remap class sits on <html> with them", () => {
    assert.match(tag("html"), /font-thai/);
    assert.doesNotMatch(tag("body"), /font-thai/);
  });

  it("app theme no longer pins body to the system font stack", () => {
    assert.doesNotMatch(read("src/app/app-theme.css"), /BlinkMacSystemFont/);
  });
});

describe("font files", () => {
  const used = [...css.matchAll(/url\("\/fonts\/([^"]+)"\)/g)].map((m) => m[1]);

  it("every file in fonts.css exists, and none is left over", () => {
    const files = fs.readdirSync(path.join(root, "public/fonts")).filter((f) => f.endsWith(".woff2"));
    assert.ok(used.length > 0);
    assert.deepEqual([...new Set(used)].sort(), files.sort());
  });

  it("the name changes with the content, since browsers keep it for a year", () => {
    for (const file of new Set(used)) {
      const hash = createHash("sha256").update(fs.readFileSync(path.join(root, "public/fonts", file))).digest("hex");
      assert.equal(file.split(".").at(-2), hash.slice(0, 8), file);
    }
  });

  it("preloaded fonts are ones the CSS uses", () => {
    for (const href of PRELOADED_FONTS) assert.ok(used.includes(href.replace("/fonts/", "")), href);
  });

  it("the build does not fetch fonts from Google", () => {
    for (const file of ["src/app/[locale]/layout.tsx", "src/app/layout.tsx", ".storybook/preview.tsx"]) {
      assert.doesNotMatch(read(file), /next\/font\/google/, file);
    }
  });
});

describe("fonts of the plain HTML pages", () => {
  const sheet = read("public/fonts/pages.css");
  const used = [...sheet.matchAll(/url\("\/fonts\/pages\/([^"]+)"\)/g)].map((m) => m[1]);

  it("every file in pages.css exists, none is left over, and names hold the content hash", () => {
    const files = fs.readdirSync(path.join(root, "public/fonts/pages")).filter((f) => f.endsWith(".woff2"));
    assert.ok(used.length > 0);
    assert.deepEqual([...new Set(used)].sort(), files.sort());
    for (const file of files) {
      const hash = createHash("sha256").update(fs.readFileSync(path.join(root, "public/fonts/pages", file))).digest("hex");
      assert.equal(file.split(".").at(-2), hash.slice(0, 8), file);
    }
  });

  it("the pages use it and do not ask Google for fonts", () => {
    for (const file of ["public/demos/mes.html", "public/demos/serum.html", "public/media-kit.html"]) {
      assert.match(read(file), /href="\/fonts\/pages\.css"/, file);
      assert.doesNotMatch(read(file), /fonts\.(googleapis|gstatic)\.com/, file);
    }
  });
});
