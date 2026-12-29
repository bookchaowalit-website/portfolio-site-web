import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { allProjects, categoryMeta, getCatalogFeaturedProjects, type ProblemLane } from "../app-projects.ts";
import { productEntries, productTextTh } from "../products.ts";
import source from "../products.json" with { type: "json" };

const lanes: string[] = ["decisions", "solo-ops", "growth", "knowledge", "dev-ai", "experience"] satisfies ProblemLane[];

describe("own products", () => {
  it("shows every product of the registry file, in a category and lane that exist", () => {
    for (const card of source.products) {
      const project = allProjects.find(({ slug }) => slug === card.slug);
      assert.ok(project, card.slug);
      assert.ok(project.category in categoryMeta, card.slug);
      assert.ok(lanes.includes(project.problemLane), card.slug);
      assert.ok(["Live", "Prototype", "Internal System", "Experiment"].includes(project.evidenceLevel ?? ""), card.slug);
    }
  });

  it("puts them in the Featured block", () => {
    const featured = getCatalogFeaturedProjects().map(({ slug }) => slug);
    for (const { slug } of source.products) assert.ok(featured.includes(slug), slug);
  });

  it("says what is not there yet, and names no price", () => {
    for (const card of source.products) {
      for (const text of [card.en, card.th]) {
        assert.ok(text.tradeoff.length > 20, card.slug);
        assert.doesNotMatch(Object.values(text).join(" "), /[฿$]|\d\s*บาท|\bbaht\b|\bTHB\b/, card.slug);
      }
    }
  });

  it("names a product in the letters of the page's language", () => {
    const thai = /[\u0E00-\u0E7F]/;
    for (const { slug, name, description } of productEntries) {
      assert.doesNotMatch(name + description, thai, slug);
      assert.match(productTextTh[slug].description, /^[\u0E00-\u0E7F]+: /, slug);
    }
  });
});
