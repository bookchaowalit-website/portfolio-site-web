import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { before, describe, it } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// PDPA consent banner: shown only when analytics is configured; declining is as
// easy as accepting (same size and same style); a labelled region; bilingual
// text from messages/{en,th}.json. Node cannot run TSX directly, so the
// component is transpiled with TypeScript into node_modules/.cache first.
const root = path.resolve(import.meta.dirname, "../../..");
const source = path.join(root, "src/components/analytics/consent-banner.tsx");
const messages = (locale: string) => JSON.parse(fs.readFileSync(path.join(root, `messages/${locale}.json`), "utf8"));

type BannerText = { region: string; title: string; body: string; decline: string; accept: string; choices: string; privacy: string };
let banner: any;

before(async () => {
  const out = ts.transpileModule(fs.readFileSync(source, "utf8"), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = path.join(root, "node_modules/.cache/consent-banner-test");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `consent-banner-${process.pid}.mjs`);
  fs.writeFileSync(file, out);
  banner = await import(pathToFileURL(file).href);
});

const text = (locale: string): BannerText & { privacyHref: string } => ({ ...messages(locale).analyticsConsent, privacyHref: `/${locale}/privacy` });

describe("consent banner", () => {
  it("only imports React: no analytics SDK or provider code in the banner", () => {
    const imports = [...fs.readFileSync(source, "utf8").matchAll(/^import\s+(?!type\b).*from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
    assert.deepEqual(imports.filter((name) => name !== "react"), []);
  });

  it("split panels: the first-visit banner sits at the top of <body>, the rest at the bottom", () => {
    // Top slot: only the first-visit banner (early in the HTML so it paints
    // in the first frame). Bottom slot: the choices control and a reopened banner.
    assert.equal(banner.panelFor("top", true, "unknown", false), "banner");
    assert.equal(banner.panelFor("top", true, "granted", false), "hidden");
    assert.equal(banner.panelFor("top", true, "denied", true), "hidden");
    assert.equal(banner.panelFor("top", false, "unknown", false), "hidden");
    assert.equal(banner.panelFor("bottom", true, "unknown", false), "hidden");
    assert.equal(banner.panelFor("bottom", true, "granted", false), "choices");
    assert.equal(banner.panelFor("bottom", true, "denied", true), "banner");
    assert.equal(banner.panelFor("bottom", false, "granted", true), "hidden");
  });

  it("panel state: hidden when off, banner until a choice, then a small choices control", () => {
    assert.equal(banner.panelState(false, "unknown", false), "hidden");
    assert.equal(banner.panelState(false, "granted", true), "hidden");
    assert.equal(banner.panelState(true, "unknown", false), "banner");
    assert.equal(banner.panelState(true, "granted", false), "choices");
    assert.equal(banner.panelState(true, "denied", false), "choices");
    assert.equal(banner.panelState(true, "denied", true), "banner");
  });

  for (const locale of ["en", "th"]) {
    it(`${locale}: labelled region, Decline then Allow with the same size and style, 44px targets`, () => {
      const t = text(locale);
      const html = renderToStaticMarkup(React.createElement(banner.ConsentBanner, { text: t, onAccept() {}, onDecline() {} }));
      assert.match(html, /role="region"/);
      assert.ok(html.includes(`aria-label="${t.region}"`), "region labelled from messages");
      const buttons = [...html.matchAll(/<button([^>]*)>([^<]+)<\/button>/g)].map((m) => ({
        className: /class="([^"]+)"/.exec(m[1])![1],
        label: m[2],
      }));
      assert.deepEqual(buttons.map((b) => b.label), [t.decline, t.accept]);
      assert.equal(buttons[0].className, buttons[1].className, "same size and same visual style for both choices");
      assert.match(buttons[0].className, /min-h-\[44px\]/);
      assert.match(html, /PostHog/);
      assert.match(html, /EU/);
      assert.doesNotMatch(html, /checked|by continuing/i, "no pre-ticked or implied consent");
    });

    it(`${locale}: one or two lines of text with a link to /${locale}/privacy (2026-11-18 UX review)`, () => {
      const t = text(locale);
      const html = renderToStaticMarkup(React.createElement(banner.ConsentBanner, { text: t, onAccept() {}, onDecline() {} }));
      assert.ok(html.includes(`href="/${locale}/privacy"`), "links the privacy page");
      assert.ok(html.includes(`>${t.privacy}</a>`), "privacy link text from messages");
      assert.ok(t.body.length <= 100, `body is ${t.body.length} chars; keep it to one or two lines`);
      assert.equal([...html.matchAll(/<p[ >]/g)].length, 1, "a single line of text, no separate title row");
    });

    it(`${locale}: says consent covers project clicks too, keeps Thai leading, equal-width choices (Codex 2026-11-19)`, () => {
      const t = text(locale);
      assert.match(t.body, locale === "th" ? /คลิก/ : /click/i, "consent covers view_project / click_demo / click_source");
      const html = renderToStaticMarkup(React.createElement(banner.ConsentBanner, { text: t, onAccept() {}, onDecline() {} }));
      const p = /<p class="([^"]+)"/.exec(html)![1];
      assert.match(p, /\[&(?:amp;)?:lang\(th\)\]:leading-\[1\.7\]/, "Thai body text keeps the 1.7 floor leading");
      assert.match(html, /class="grid shrink-0 grid-cols-2/, "two equal 1fr columns sized by the longer label");
      const buttons = [...html.matchAll(/<button class="([^"]+)"/g)].map((m) => m[1]);
      assert.ok(buttons.every((c) => /\bw-full\b/.test(c) && !/flex-none|flex-1/.test(c)), "each button fills its column");
    });
  }

  it("is a compact bar pinned to the bottom edge, in the corner from lg up (2026-12-11 UX review)", () => {
    // The floating card (bottom-2 / bottom-6, shadow) covered the hero buttons
    // on laptops and phones. Now: flush with the bottom edge, full width on
    // phones and tablets, and from lg a corner bar narrower than the space
    // beside the centred hero buttons (half the viewport minus 11rem).
    const html = renderToStaticMarkup(React.createElement(banner.ConsentBanner, { text: text("en"), onAccept() {}, onDecline() {} }));
    const region = /<div([^>]*role="region"[^>]*)>/.exec(html)![1];
    const cls = /class="([^"]+)"/.exec(region)![1].split(/\s+/);
    for (const c of ["fixed", "inset-x-0", "bottom-0", "border-t", "bg-background", "lg:left-auto", "lg:w-[min(34rem,calc(50vw-11rem))]"]) {
      assert.ok(cls.includes(c), `region has ${c}`);
    }
    assert.ok(!cls.some((c) => /^(sm:)?(bottom|inset-x)-[1-9]/.test(c) || /shadow/.test(c)), "no floating gap or shadow");
  });

  it("marks the first-visit banner so the pre-paint script can hide it for returning visitors", () => {
    const first = renderToStaticMarkup(React.createElement(banner.ConsentBanner, { text: text("en"), onAccept() {}, onDecline() {} }));
    assert.match(first, /data-consent-banner="initial"/);
    const reopened = renderToStaticMarkup(
      React.createElement(banner.ConsentBanner, { text: text("en"), reopened: true, onAccept() {}, onDecline() {} }),
    );
    assert.match(reopened, /data-consent-banner="reopened"/, "a banner the visitor reopened is never hidden");
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    assert.match(css, /html\[data-consent\]\s+\[data-consent-banner="initial"\]\s*\{\s*display:\s*none/);
  });

  it("buttons call back with the choice", () => {
    const calls: string[] = [];
    const element = banner.ConsentBanner({ text: text("en"), onAccept: () => calls.push("granted"), onDecline: () => calls.push("denied") });
    const found: { props: { onClick: () => void } }[] = [];
    const walk = (node: any): void => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (node.props?.onClick) found.push(node);
      walk(node.props?.children);
    };
    walk(element);
    found.forEach((node) => node.props.onClick());
    assert.deepEqual(calls, ["denied", "granted"]);
  });

  it("choices control reopens the banner and is a 44px tap target", () => {
    let opened = 0;
    const element = banner.ConsentChoicesLink({ label: text("th").choices, onOpen: () => (opened += 1) });
    element.props.onClick();
    assert.equal(opened, 1);
    const html = renderToStaticMarkup(element);
    assert.ok(html.includes(text("th").choices));
    assert.match(html, /min-h-\[44px\]/);
    // In page flow under the footer: a floating control would cover content on phones.
    assert.doesNotMatch(html, /\bfixed\b/);
  });

  it("reserves its own height as bottom scroll space so focus is never hidden behind it (WCAG 2.4.11)", () => {
    const observers: any[] = [];
    const g = globalThis as any;
    g.ResizeObserver = class {
      cb: () => void;
      disconnected = false;
      constructor(cb: () => void) { this.cb = cb; observers.push(this); }
      observe() {}
      disconnect() { this.disconnected = true; }
    };
    const rootStyle: any = {
      props: {} as Record<string, string>,
      setProperty(k: string, v: string) { this.props[k] = v; },
      removeProperty(k: string) { delete this.props[k]; },
    };
    g.document = { documentElement: { style: rootStyle }, body: { style: {} } };
    try {
      const el = { offsetHeight: 120 };
      const cleanup = banner.reserveScrollSpace(el);
      assert.equal(g.document.documentElement.style.scrollPaddingBottom, "152px");
      assert.equal(g.document.body.style.paddingBottom, "152px");
      assert.equal(rootStyle.props["--consent-bar-h"], "120px");
      el.offsetHeight = 200; // narrow screen: the text wraps and the banner grows
      observers[0].cb();
      assert.equal(g.document.documentElement.style.scrollPaddingBottom, "232px");
      cleanup();
      assert.equal(observers[0].disconnected, true);
      assert.equal(g.document.documentElement.style.scrollPaddingBottom, "");
      assert.equal(g.document.body.style.paddingBottom, "");
      assert.equal(rootStyle.props["--consent-bar-h"], undefined);
      assert.equal(banner.reserveScrollSpace(null), undefined);
    } finally {
      delete g.ResizeObserver;
      delete g.document;
    }
  });

  it("en and th messages have the same keys and Thai text is translated", () => {
    const en = text("en");
    const th = text("th");
    assert.deepEqual(Object.keys(th).sort(), Object.keys(en).sort());
    for (const key of Object.keys(messages("en").analyticsConsent) as (keyof BannerText)[]) {
      assert.ok(en[key].trim() && th[key].trim(), key);
    }
    assert.notEqual(th.body, en.body);
    assert.match(th.body, /[฀-๿]/);
  });
});
