// The site's own endpoints over real HTTP: right request, wrong method, wrong body, limits.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { postJson, startSite } from "../support/server.mjs";

// VERCEL_ENV=preview: the bot check is skipped there, so the checks behind it can be reached.
let site;
before(async () => {
  site = await startSite({ VERCEL_ENV: "preview" });
});
after(() => site?.stop());

const send = (route, body) => postJson(`${site.base}${route}`, body);
const answer = async (response) => ({ status: response.status, body: await response.json() });

describe("/api/mcp", () => {
  const rpc = async (body) => answer(await send("/api/mcp", body));

  it("describes itself on GET and lists the same tools on tools/list", async () => {
    const info = await answer(await fetch(`${site.base}/api/mcp`));
    assert.equal(info.status, 200);
    const listed = await rpc({ type: "tools/list" });
    assert.equal(listed.status, 200);
    assert.deepEqual(listed.body.tools, info.body.tools);
    assert.ok(info.body.tools.length > 0);
  });

  it("answers initialize with the request id, and ping", async () => {
    const hello = await rpc({ method: "initialize", id: "req-7" });
    assert.equal(hello.status, 200);
    assert.equal(hello.body.id, "req-7");
    assert.equal(hello.body.serverInfo.name, "bookchaowalit-portfolio-mcp");
    assert.deepEqual(await rpc({ type: "ping" }), { status: 200, body: { type: "pong" } });
  });

  it("refuses an unknown method, a call without a tool and an unknown tool", async () => {
    for (const [body, status, code] of [
      [{ type: "tools/delete" }, 404, -32601],
      [{}, 404, -32601],
      [{ type: "tools/call" }, 400, -32602],
      [{ type: "tools/call", tool: "drop_tables" }, 404, -32601],
      // Names that every JavaScript object has are not tools either.
      [{ type: "tools/call", tool: "toString" }, 404, -32601],
      [{ type: "tools/call", tool: "constructor" }, 404, -32601],
    ]) {
      const got = await rpc(body);
      assert.equal(got.status, status, JSON.stringify(body));
      assert.equal(got.body.error.code, code, JSON.stringify(body));
    }
  });

  it("answers a body that is not JSON with a parse error", async () => {
    for (const body of ["", "{", "tools/list"]) {
      const got = await rpc(body);
      assert.equal(got.status, 400, JSON.stringify(body));
      assert.equal(got.body.error.code, -32700);
    }
  });

  it("marks a blog post that does not exist, or no slug, as an error", async () => {
    for (const args of [{}, { slug: "no-such-post" }, { slug: "../../package" }]) {
      const got = await rpc({ type: "tools/call", tool: "get_blog_post", args });
      assert.equal(got.status, 500, JSON.stringify(args));
      assert.equal(got.body.error, true);
      assert.equal(JSON.parse(got.body.result).success, false);
    }
  });

  it("keeps a post limit inside the range its schema states", async () => {
    const posts = async (args) => {
      const got = await rpc({ type: "tools/call", tool: "get_blog_posts", args });
      return JSON.parse(got.body.result).count;
    };
    const all = await posts({});
    assert.ok(all > 2, "the site has enough posts for this test");
    assert.equal(await posts({ limit: 2 }), 2);
    assert.equal(await posts({ limit: -1 }), 1);
    assert.equal(await posts({ limit: 1_000_000 }), Math.min(all, 50));
  });

  it("lets a browser on another origin call it, and no other method", async () => {
    const preflight = await fetch(`${site.base}/api/mcp`, { method: "OPTIONS" });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
    const posted = await send("/api/mcp", { type: "ping" });
    assert.equal(posted.headers.get("access-control-allow-origin"), "*");
    for (const method of ["PUT", "DELETE"]) {
      assert.equal((await fetch(`${site.base}/api/mcp`, { method })).status, 405, method);
    }
  });
});

describe("/api/contact", () => {
  const message = { name: "Test Person", email: "person@example.com", subject: "Hello", message: "A test" };
  const contact = async (body) => answer(await send("/api/contact", body));

  it("takes POST only", async () => {
    assert.equal((await fetch(`${site.base}/api/contact`)).status, 405);
  });

  it("refuses a body that is not an object, a missing or blank field and a bad address", async () => {
    for (const body of [
      "not json",
      [],
      "null",
      {},
      { ...message, name: undefined },
      { ...message, message: "   " },
      { ...message, subject: 5 },
      { ...message, email: "person@nowhere" },
    ]) {
      const got = await contact(body);
      assert.equal(got.status, 400, JSON.stringify(body));
      assert.equal(got.body.code, "VALIDATION_ERROR");
    }
  });

  it("accepts each field at its limit and refuses one character more", async () => {
    const longest = { name: 120, email: 254, subject: 200, message: 5000 };
    for (const [field, limit] of Object.entries(longest)) {
      const value = (length) =>
        field === "email" ? `${"a".repeat(length - "@example.com".length)}@example.com` : "a".repeat(length);
      const over = await contact({ ...message, [field]: value(limit + 1) });
      assert.equal(over.status, 400, field);
      assert.match(over.body.error, /too long/);
      // At the limit it passes every check and stops only because no mail service is set up here.
      assert.equal((await contact({ ...message, [field]: value(limit) })).status, 503, field);
    }
  });

  it("says that it cannot deliver instead of claiming a message was sent", async () => {
    const got = await contact(message);
    assert.equal(got.status, 503);
    assert.equal(got.body.code, "CONTACT_SERVICE_UNAVAILABLE");
    assert.equal(got.body.success, undefined);
  });
});

describe("/api/newsletter", () => {
  const signUp = async (body) => answer(await send("/api/newsletter", body));

  it("takes POST only", async () => {
    assert.equal((await fetch(`${site.base}/api/newsletter`)).status, 405);
  });

  it("refuses a bad address and a body that is not a JSON object", async () => {
    for (const body of [{}, { email: 5 }, { email: "person@nowhere" }, "not json", "null"]) {
      const got = await signUp(body);
      assert.equal(got.status, 400, JSON.stringify(body));
      assert.equal(got.body.error, "Invalid email address");
    }
  });

  it("says that sign-up is not open while no list is configured", async () => {
    const got = await signUp({ email: "person@example.com" });
    assert.equal(got.status, 503);
    assert.equal(got.body.code, "NEWSLETTER_NOT_CONFIGURED");
  });
});

describe("/api/search and /api/screenshot", () => {
  it("search lists posts on GET and takes no other method", async () => {
    const got = await answer(await fetch(`${site.base}/api/search`));
    assert.equal(got.status, 200);
    assert.deepEqual(Object.keys(got.body[0]), ["slug", "title", "excerpt", "tags", "publishedAt"]);
    assert.equal((await send("/api/search", {})).status, 405);
  });

  it("takes a picture only of a project of this site", async () => {
    for (const url of [
      "",
      "not-a-url",
      "http://bookchaowalit.com",
      "https://example.com/",
      "https://169.254.169.254/latest/meta-data/",
      "javascript:alert(1)",
    ]) {
      const response = await fetch(`${site.base}/api/screenshot?url=${encodeURIComponent(url)}`, {
        redirect: "manual",
      });
      assert.equal(response.status, 400, url);
    }
  });
});

describe("the bot check outside a preview", () => {
  let production;
  before(async () => {
    production = await startSite();
  });
  after(() => production?.stop());

  it("refuses a contact message when no Turnstile secret is set", async () => {
    const response = await postJson(`${production.base}/api/contact`, {
      name: "Test Person",
      email: "person@example.com",
      subject: "Hello",
      message: "A test",
      turnstileToken: "made-up",
    });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).code, "BOT_CHECK_FAILED");
  });
});
