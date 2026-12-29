import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { allProjects, getOpenDemoCount } from "../app-projects.ts";
import { projectCounts } from "../project-counts.ts";

const read = (path: string) => readFileSync(path, "utf8");

const PLACES = [
  "messages/en.json",
  "messages/th.json",
  "src/app/[locale]/page.tsx",
  "src/app/[locale]/projects/page.tsx",
  "src/app/manifest.ts",
  "src/app/projects-rss.xml/route.ts",
  "src/app/projects-rss-th.xml/route.ts",
  "content/blog/solopreneur-tech-stack-2026.mdx",
];

describe("project counts in prose", () => {
  it("come from the catalogue", () => {
    assert.equal(projectCounts.total, allProjects.length);
    assert.equal(projectCounts.openDemos, getOpenDemoCount());
    assert.ok(projectCounts.openDemos <= projectCounts.total);
  });

  it("never go back to a rounded claim", () => {
    for (const path of PLACES) assert.doesNotMatch(read(path), /100\+|มากกว่า 100/, path);
  });

  it("are filled in by the page in both languages of the About fact", () => {
    for (const locale of ["en", "th"]) {
      const fact: string = JSON.parse(read(`messages/${locale}.json`)).about.funFact2;
      assert.match(fact, /\{total\}/, locale);
      assert.match(fact, /\{openDemos\}/, locale);
    }
  });

  // The article is plain MDX and cannot read the catalogue: change its number when this fails.
  it("match the number written in the tech stack article", () => {
    const article = read("content/blog/solopreneur-tech-stack-2026.mdx");
    assert.equal(article.match(/portfolio of (\d+) projects/)?.[1], String(allProjects.length));
  });
});
