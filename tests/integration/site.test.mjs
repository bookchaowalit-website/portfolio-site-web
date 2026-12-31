// Parts of the built site working together over real HTTP: an MCP tool's answer has to lead to
// the page, the feeds and the search index of the same thing.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, describe, it } from "node:test";

import { postJson, startSite } from "../support/server.mjs";

// Stands in for /api/github, which the get_github_repos tool calls at NEXT_PUBLIC_BASE_URL.
const repos = Array.from({ length: 12 }, (_, i) => ({ name: `repo-${i}`, stars: i }));
let githubStatus = 200;
const asked = [];
const github = createServer((request, response) => {
  asked.push(request.url);
  response.writeHead(githubStatus, { "content-type": "application/json" });
  response.end(JSON.stringify({ repos, username: "example", fetchedAt: "2026-01-01T00:00:00.000Z" }));
});

let site;
before(async () => {
  github.listen(0, "127.0.0.1");
  await once(github, "listening");
  site = await startSite({
    VERCEL_ENV: "preview",
    NEXT_PUBLIC_BASE_URL: `http://127.0.0.1:${github.address().port}`,
  });
});
after(async () => {
  await site?.stop();
  github.close();
});

async function call(tool, args) {
  const response = await postJson(`${site.base}/api/mcp`, { type: "tools/call", tool, args });
  const body = await response.json();
  return { status: response.status, result: JSON.parse(body.result) };
}

async function text(route) {
  const response = await fetch(`${site.base}${route}`);
  assert.equal(response.status, 200, route);
  return response.text();
}

const locations = (xml, tag) =>
  [...xml.matchAll(new RegExp(`<${tag}>([^<]+)</${tag}>`, "g"))].map((m) => new URL(m[1]).pathname);

const escaped = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("a blog post", () => {
  it("is the same list in the MCP tool, the search index, the feed and the sitemap", async () => {
    const { result } = await call("get_blog_posts");
    const slugs = result.posts.map((post) => post.slug).sort();
    assert.ok(slugs.length > 0);
    const search = JSON.parse(await text("/api/search"));
    assert.deepEqual(search.map((post) => post.slug).sort(), slugs);
    const feed = locations(await text("/rss.xml"), "link");
    const sitemap = locations(await text("/sitemap.xml"), "loc");
    for (const slug of slugs) {
      assert.ok(feed.includes(`/en/blog/${slug}`), `rss.xml lacks ${slug}`);
      assert.ok(sitemap.includes(`/en/blog/${slug}`), `sitemap.xml lacks ${slug}`);
    }
  });

  it("listed by the MCP tool can be read by the tool and opened as a page", async () => {
    const [newest] = (await call("get_blog_posts", { limit: 1 })).result.posts;
    const { status, result } = await call("get_blog_post", { slug: newest.slug });
    assert.equal(status, 200);
    assert.equal(result.post.title, newest.title);
    assert.ok(result.post.content.length > 100);
    assert.ok((await text(`/en/blog/${newest.slug}`)).includes(escaped(newest.title)));
  });
});

describe("a project", () => {
  it("listed by the MCP tool has its page and a place in the sitemap", async () => {
    const { result } = await call("get_projects", { featured: true });
    assert.ok(result.count > 0 && result.count < result.totalProjects);
    const sitemap = locations(await text("/sitemap.xml"), "loc");
    for (const project of result.projects) {
      assert.ok(sitemap.includes(`/en/projects/${project.slug}`), `sitemap.xml lacks ${project.slug}`);
    }
    const [first] = result.projects;
    assert.ok((await text(`/en/projects/${first.slug}`)).includes(escaped(first.name)));
  });

  it("is reached from the address without a language", async () => {
    const response = await fetch(`${site.base}/projects`, { redirect: "manual" });
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), "/en/projects");
  });
});

describe("the GitHub tool", () => {
  it("asks the site's GitHub route and passes on at most the number asked for", async () => {
    const { status, result } = await call("get_github_repos", { limit: 3 });
    assert.equal(status, 200);
    assert.equal(asked.at(-1), "/api/github");
    assert.deepEqual(result.repos, repos.slice(0, 3));
    assert.equal(result.username, "example");
    assert.equal((await call("get_github_repos")).result.count, 8);
  });

  it("reports an error, not an empty list, when that route fails", async () => {
    githubStatus = 502;
    const { status, result } = await call("get_github_repos");
    githubStatus = 200;
    assert.equal(status, 500);
    assert.equal(result.success, false);
    assert.match(result.error, /502/);
  });
});
