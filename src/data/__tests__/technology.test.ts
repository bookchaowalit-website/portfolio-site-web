import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { allProjects } from "../app-projects.ts";
import { th } from "../technology-th.ts";
import { getTechnology, type Portfolio } from "../technology.ts";

const data = JSON.parse(readFileSync(new URL("../technology-portfolio.json", import.meta.url), "utf8")) as Portfolio;

test("every work has its Thai text, and no Thai text is left over", () => {
  assert.deepEqual(Object.keys(th).sort(), data.works.map((w) => w.id).sort());
  for (const [id, [solution, limit]] of Object.entries(th)) assert.ok(/[ก-๙]/.test(solution) && /[ก-๙]/.test(limit), id);
});

test("the numbers add up and are the same in both languages", () => {
  const en = getTechnology("en", data);
  const thai = getTechnology("th", data);
  assert.deepEqual(en.totals, thai.totals);
  assert.equal(en.shown.length + en.missing.length, data.fields.length);
  assert.equal(en.totals.fields[0], en.shown.length);
  assert.equal(en.groups.reduce((n, g) => n + g.works.length, 0), data.works.filter((w) => w.level >= 2).length);
});

test("every link inside the page has a target", () => {
  const { shown, groups } = getTechnology("en", data);
  const ids = new Set(groups.flatMap((g) => g.works.map((w) => w.id)));
  for (const field of shown) for (const area of field.areas) for (const work of area.works) assert.ok(ids.has(work.id), work.id);
});

test("a case study link leads to a project of this site", () => {
  const slugs = new Set(allProjects.map((p) => p.slug));
  for (const g of getTechnology("en", data).groups) for (const w of g.works) if (w.caseStudy) assert.ok(slugs.has(w.caseStudy), w.caseStudy);
});

test("links are plain https addresses and nothing private is in the file", () => {
  for (const w of data.works) {
    for (const url of [w.demo, w.source]) assert.ok(url === null || /^https:\/\/[^?#@]+$/.test(url), `${w.id}: ${url}`);
    assert.deepEqual(Object.keys(w).filter((k) => /private|customer|reposit|sells/.test(k)), [], w.id);
  }
});

test("a prototype is never called running", () => {
  const prototypes = getTechnology("en", data).groups.find((g) => g.level === 2);
  assert.equal(prototypes?.name, "Prototype");
  assert.ok(data.works.filter((w) => w.level === 2).every((w) => prototypes?.works.some((p) => p.id === w.id)));
});
