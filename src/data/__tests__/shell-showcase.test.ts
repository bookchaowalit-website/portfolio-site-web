import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  allProjects,
  CATALOG_FEATURED_LIMIT,
  getCatalogFeaturedProjects,
  getFeaturedCounts,
  getHomeFeaturedProjects,
  HOME_FEATURED_LIMIT,
  publicDemoUrl,
  publicSourceUrl,
} from "../app-projects.ts";
import { offlineDemoSlugs } from "../offline-demos.ts";

// 2026-11-13..19 the productivity apps, the data dashboards and the devtools
// suite were rebuilt on shared shells (App shell, Dashboard shell, Workbench).
// The cards must link the live hosts and say what each repo ships now.
const appShell: Record<string, string> = {
  services: "services",
  "todo-board": "todo-board",
  reminders: "reminders",
  checklists: "checklists",
  "notes-app": "notes-app",
  journal: "journal",
  ideas: "ideas",
  "goal-tracker": "goal-tracker",
  "habit-tracker": "habit-tracker",
  "kanban-board": "kanban-board",
  "time-tracker": "time-tracker",
  "ops-center": "ops",
  "pomodoro-timer": "pomodoro-timer",
  "calendar-app": "calendar-app",
};

const dashboardShell: Record<string, string> = {
  "energy-dashboard": "energy",
  status: "status",
  "uptime-monitor": "uptime-monitor",
  "link-analytics": "link-analytics",
  "seo-analyzer": "seo-analyzer",
  "real-estate-analyzer": "real-estate",
};

const find = (slug: string) => {
  const project = allProjects.find((candidate) => candidate.slug === slug);
  assert.ok(project, `${slug} must stay in the catalog`);
  return project;
};

describe("shell rebuild showcase", () => {
  for (const [shell, apps] of [["App shell", appShell], ["Dashboard shell", dashboardShell]] as const) {
    for (const [slug, host] of Object.entries(apps)) {
      it(`${slug} links ${host}.bookchaowalit.com and names the ${shell}`, () => {
        const project = find(slug);
        assert.equal(project.url, `https://${host}.bookchaowalit.com`);
        assert.equal(publicDemoUrl(project), offlineDemoSlugs.has(slug) ? "" : project.url);
        assert.ok(publicSourceUrl(project), `${slug} links its public repository`);
        assert.ok(JSON.stringify(project.caseStudy).includes(shell), `${slug} case study names the ${shell}`);
      });
    }
  }

  it("lists the Devtools Workbench as one featured suite card over its 17 tool cards", () => {
    const suite = find("devtools-workbench");
    assert.equal(suite.url, "https://devtools.bookchaowalit.com");
    assert.equal(suite.repo, "bookchaowalit-website/devtools-suite-web");
    assert.ok(suite.featuredRank != null, "the suite is featured");
    const tools = allProjects.filter((project) => project.url.startsWith("https://devtools.bookchaowalit.com/"));
    assert.equal(tools.length, 17);
    assert.match(suite.description, /\b17\b/);
    assert.ok(JSON.stringify(suite.caseStudy).includes("Workbench shell"));
  });

  it("does not claim the Markdown Editor saves drafts (draft saving was removed)", () => {
    const editor = JSON.stringify(find("markdown-editor"));
    assert.doesNotMatch(editor, /Keep draft|opt-in draft|saves the text/);
    assert.match(editor, /nothing is saved/);
    const workbench = find("devtools-workbench").caseStudy?.result ?? "";
    assert.match(workbench, /only Clipboard Manager saves data/);
    assert.doesNotMatch(workbench, /Markdown Editor \(an opt-in draft\)/);
  });

  it("drops copy the shell rebuild made stale", () => {
    const stale: [string, RegExp][] = [
      ["kanban-board", /On deck|In rehearsal|Cleared|Back\/Advance/],
      ["energy-dashboard", /dark control-room/i],
      ["status", /24h\/7d\/30d/],
      ["goal-tracker", /cannot be added or removed/i],
      ["cron", /only checks for five fields/i],
      ["real-estate-analyzer", /ledger-style decision desk/i],
      ["ideas", /Idea Field|signal/i],
    ];
    for (const [slug, claim] of stale) {
      assert.doesNotMatch(JSON.stringify(find(slug)), claim, `${slug} still carries stale copy`);
    }
  });
});

describe("featured cards", () => {
  const featured = allProjects.filter((project) => project.featuredRank != null);

  it("feature only cards whose demo answers, or internal systems with public source", () => {
    for (const project of featured) {
      const demo = publicDemoUrl(project);
      const internal = project.evidenceLevel === "Internal System" && Boolean(publicSourceUrl(project));
      assert.ok(demo || internal, `${project.slug} is featured without a demo or source to open`);
    }
  });

  it("keeps BookNBook archived with no demo link since consulting.bookchaowalit.com was removed (2026-11-29)", () => {
    const booknbook = find("booknbook");
    assert.equal(booknbook.featured, false);
    assert.equal(booknbook.featuredRank, undefined);
    assert.equal(booknbook.demoUnavailable, true);
    assert.equal(booknbook.status, "archived");
    assert.equal(booknbook.url, "");
  });

  it("keeps featured ranks unique", () => {
    const ranks = featured.map((project) => project.featuredRank);
    assert.equal(new Set(ranks).size, ranks.length);
  });

  it("shows Devtools Workbench, Chat Playground and the 3D scene on the home page, in that order, each with a picture and a demo to open", () => {
    const home = getHomeFeaturedProjects();
    assert.deepEqual(home.map((project) => project.slug), ["devtools-workbench", "chat-playground", "scene-in-parts"]);
    assert.equal(home.length, HOME_FEATURED_LIMIT);
    for (const project of home) {
      assert.ok(project.evidenceLevel, `${project.slug} states its evidence level`);
      assert.ok(project.problemLane, `${project.slug} states its type of work`);
      assert.ok(project.promise, `${project.slug} links its case study page`);
      assert.match(publicDemoUrl(project), /^https:\/\//, `${project.slug} needs a demo to open`);
      assert.ok(project.previewImage, `${project.slug} needs a picture: the home page shows the work, not only words`);
    }
  });

  it("counts featured and other cards so they always add up to the catalog", () => {
    for (const shown of [getHomeFeaturedProjects(), getCatalogFeaturedProjects()]) {
      const counts = getFeaturedCounts(shown);
      assert.equal(counts.featured, shown.length);
      assert.equal(counts.featured + counts.other, allProjects.length);
      assert.equal(counts.total, allProjects.length);
    }
    assert.ok(getCatalogFeaturedProjects().length <= CATALOG_FEATURED_LIMIT);
    // The home cards that have a picture and an open demo lead the /projects Featured block, in the same order.
    const lead = getHomeFeaturedProjects().filter((project) => project.previewImage && publicDemoUrl(project));
    assert.ok(lead.length > 0);
    assert.deepEqual(
      getCatalogFeaturedProjects().slice(0, lead.length).map((project) => project.slug),
      lead.map((project) => project.slug),
    );
  });

  it("follows the catalog when a card is added or removed", () => {
    const home = getHomeFeaturedProjects();
    const fewer = allProjects.slice(0, -1).filter((project) => !home.includes(project)).concat(home);
    assert.deepEqual(getFeaturedCounts(home, fewer), { featured: 3, other: fewer.length - 3, total: fewer.length });
    const withoutFirst = allProjects.filter((project) => project.slug !== home[0].slug);
    assert.equal(getHomeFeaturedProjects(withoutFirst).length, HOME_FEATURED_LIMIT);
    assert.deepEqual(getFeaturedCounts(home, withoutFirst), { featured: 2, other: withoutFirst.length - 2, total: withoutFirst.length });
  });

  it("writes the count labels with placeholders, never a typed number, in both languages", () => {
    for (const locale of ["en", "th"]) {
      const messages = JSON.parse(readFileSync(new URL(`../../../messages/${locale}.json`, import.meta.url), "utf8"));
      const labels: [string, string[]][] = [
        [messages.home.viewAllProjectsCount, ["{total}"]],
        [messages.projects.homeFeaturedCounts, ["{featured}", "{other}", "{total}"]],
        [messages.projects.featuredOfTotal, ["{featured}", "{total}"]],
        [messages.projects.otherProjectsCount, ["{count"]],
      ];
      for (const [label, placeholders] of labels) {
        assert.equal(typeof label, "string", `${locale} is missing a count label`);
        for (const placeholder of placeholders) assert.ok(label.includes(placeholder), `${locale}: "${label}" needs ${placeholder}`);
        assert.doesNotMatch(label, /\d/, `${locale}: "${label}" must not type a number`);
      }
    }
  });
});
