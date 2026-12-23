import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { allProjects, getCatalogFeaturedProjects, getOpenDemoCount, publicDemoUrl } from "../app-projects.ts";
import { offlineDemoSlugs } from "../offline-demos.ts";
import { projectDemoState } from "../../lib/project-badge.ts";

// 2026-12-23: 68 of 115 demo buttons opened an error page.
describe("offline demos", () => {
  it("lists only real cards that would otherwise link a demo", () => {
    for (const slug of offlineDemoSlugs) {
      const project = allProjects.find((candidate) => candidate.slug === slug);
      assert.ok(project, `${slug} is not in the catalog`);
      assert.equal(project.status, "live", slug);
      assert.ok(project.url, `${slug} has no demo URL to bring back`);
    }
  });

  it("shows them as offline and publishes no demo link", () => {
    for (const project of allProjects.filter((candidate) => offlineDemoSlugs.has(candidate.slug))) {
      assert.equal(projectDemoState(project), "offline", project.slug);
      assert.equal(publicDemoUrl(project), "", project.slug);
    }
  });

  it("keeps them out of the Featured block and out of the open-demo count", () => {
    assert.ok(getCatalogFeaturedProjects().every((project) => !offlineDemoSlugs.has(project.slug)));
    assert.equal(getOpenDemoCount(), allProjects.filter((project) => projectDemoState(project) === "demo").length);
  });
});
