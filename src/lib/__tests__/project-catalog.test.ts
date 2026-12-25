import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { allProjects, getCatalogFeaturedProjects, publicDemoUrl } from "../../data/app-projects.ts";
import { projectDemoState } from "../project-badge.ts";
import { matchesProjectShow, parseProjectShow, projectShowOrder, sortForCatalog } from "../project-catalog.ts";

describe("project catalog", () => {
  const sorted = sortForCatalog(allProjects);

  it("keeps every project, once", () => {
    assert.equal(sorted.length, allProjects.length);
    assert.deepEqual(new Set(sorted), new Set(allProjects));
  });

  it("puts pictures with a demo first, then other demos, then the rest, with offline and retired last", () => {
    const states = sorted.map(projectDemoState);
    const lastDemo = states.lastIndexOf("demo");
    assert.ok(states.slice(0, lastDemo + 1).every((state) => state === "demo"), "a project without a demo sits between demos");
    const order = ["demo", "none", "offline", "retired"];
    const ranks = states.map((state) => order.indexOf(state));
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
    const pictures = sorted.filter((project) => project.previewImage && publicDemoUrl(project));
    assert.deepEqual(sorted.slice(0, pictures.length), pictures);
  });

  it("features only works with a real picture and a demo to open", () => {
    const featured = getCatalogFeaturedProjects();
    assert.ok(featured.length >= 3);
    for (const project of featured) {
      assert.ok(project.previewImage, `${project.slug} needs a picture`);
      assert.equal(projectDemoState(project), "demo", `${project.slug} needs a demo`);
    }
  });

  it("reaches prototypes and offline projects by filter", () => {
    for (const project of allProjects) {
      const state = projectDemoState(project);
      assert.equal(matchesProjectShow(project, "demo"), state === "demo", project.slug);
      assert.equal(matchesProjectShow(project, "offline"), state === "offline" || state === "retired", project.slug);
    }
    for (const show of projectShowOrder) assert.ok(allProjects.some((project) => matchesProjectShow(project, show)), show);
  });

  it("reads only the filters it knows from the address", () => {
    assert.equal(parseProjectShow("offline"), "offline");
    assert.equal(parseProjectShow("stars"), undefined);
    assert.equal(parseProjectShow(undefined), undefined);
  });
});
