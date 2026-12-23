import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { allProjects, getCatalogFeaturedProjects } from "../app-projects.ts";
import { localizeProject, projectTextTh } from "../project-text-th.ts";

const thai = /[\u0E00-\u0E7F]/;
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

  it("names only projects that exist", () => {
    const slugs = new Set(allProjects.map((project) => project.slug));
    for (const slug of Object.keys(projectTextTh)) assert.ok(slugs.has(slug), slug);
  });

  it("leaves English pages and untranslated projects unchanged", () => {
    const featured = getCatalogFeaturedProjects()[0];
    assert.equal(localizeProject(featured, "en"), featured);
    const other = allProjects.find((project) => !Object.hasOwn(projectTextTh, project.slug));
    assert.ok(other);
    assert.equal(localizeProject(other, "th"), other);
  });
});
