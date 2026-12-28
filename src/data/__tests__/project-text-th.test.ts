import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { allProjects, getCatalogFeaturedProjects } from "../app-projects.ts";
import { projectCardTextTh } from "../project-card-text-th.ts";
import { localizeProject, projectSearchText, projectTextTh, textLang } from "../project-text-th.ts";

const thai = /[\u0E01-\u0E2E]/;
const texts = (project: ReturnType<typeof getCatalogFeaturedProjects>[number]) => [
  project.description,
  project.promise,
  project.problem,
  project.caseStudy?.challenge,
  project.caseStudy?.solution,
  project.caseStudy?.result,
  project.caseStudy?.tradeoff,
];

describe("Thai project text", () => {
  it("covers every catalog Featured project", () => {
    for (const project of getCatalogFeaturedProjects()) {
      for (const text of texts(localizeProject(project, "th"))) assert.match(text ?? "", thai, project.slug);
    }
  });

  it("covers the six demos reopened on 2026-12-23", () => {
    for (const slug of ["ab-testing", "contact-forms", "link-analytics", "popular-pages", "sales-pipeline", "ticket-booking"]) {
      assert.ok(Object.hasOwn(projectTextTh, slug), slug);
    }
  });

  it("has Thai letters in every text and no text left as the English", () => {
    for (const slug of Object.keys(projectTextTh)) {
      const project = allProjects.find((candidate) => candidate.slug === slug);
      assert.ok(project, slug);
      const english = texts(project);
      texts(localizeProject(project, "th")).forEach((text, index) => {
        assert.match(text ?? "", thai, slug);
        assert.notEqual(text, english[index], slug);
      });
    }
  });

  it("gives every project a Thai description, promise and problem of its own", () => {
    for (const project of allProjects) {
      const shown = localizeProject(project, "th");
      for (const key of ["description", "promise", "problem"] as const) {
        assert.match(shown[key] ?? "", thai, `${project.slug} ${key}`);
        assert.notEqual(shown[key], project[key], `${project.slug} ${key}`);
      }
    }
  });

  it("keeps one Thai text per project, in one of the two files", () => {
    for (const slug of Object.keys(projectCardTextTh)) assert.ok(!Object.hasOwn(projectTextTh, slug), slug);
  });

  it("names only projects that exist", () => {
    const slugs = new Set(allProjects.map((project) => project.slug));
    for (const slug of [...Object.keys(projectTextTh), ...Object.keys(projectCardTextTh)]) assert.ok(slugs.has(slug), slug);
  });

  it("finds a project by any text on its card, in Thai or English", () => {
    for (const project of allProjects) {
      const text = projectSearchText(project);
      for (const shown of [project, localizeProject(project, "th")]) {
        for (const part of [shown.name, shown.description, shown.promise, shown.problem]) {
          assert.ok(text.includes((part ?? "").toLowerCase()), project.slug);
        }
      }
    }
  });

  it("leaves English pages and projects it does not know unchanged", () => {
    const featured = getCatalogFeaturedProjects()[0];
    assert.equal(localizeProject(featured, "en"), featured);
    const other = { ...featured, slug: "not-in-the-catalog" };
    assert.equal(localizeProject(other, "th"), other);
  });

  it("marks only English text on Thai pages as English", () => {
    assert.equal(textLang("Month-view calendar", "th"), "en");
    assert.equal(textLang("เดโมฟอร์มติดต่อ", "th"), undefined);
    assert.equal(textLang("Month-view calendar", "en"), undefined);
    assert.equal(textLang(undefined, "th"), undefined);
  });
});
