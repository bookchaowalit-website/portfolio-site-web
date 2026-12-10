import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { getAllBlogPosts, getBlogPost, isPublishedSlug } from "../blog.ts";
import { serializeJsonLd } from "../json-ld.ts";

// 2026-12-09 security audit: a slug like `x</script>..%2F/real-post` was normalized by
// path.join to a real post, and the raw slug then went into the JSON-LD script unescaped.
describe("blog slug", () => {
  const real = getAllBlogPosts()[0].slug;

  it("accepts the exact slug of a published post", () => {
    assert.equal(isPublishedSlug(real), true);
    assert.equal(getBlogPost(real)?.slug, real);
  });

  it("rejects slugs that only resolve to a post after path normalization", () => {
    for (const slug of [
      `x</script><script>alert(1)</script>/../${real}`,
      `x/../${real}`,
      `./${real}`,
      `${real}/`,
      `${real.toUpperCase()}`,
      `${real}.mdx`,
      "../../package",
      "",
    ]) {
      assert.equal(isPublishedSlug(slug), false, slug);
      assert.equal(getBlogPost(slug), null, slug);
    }
  });
});

describe("JSON-LD serialization", () => {
  it("cannot close the script element", () => {
    // nosemgrep: javascript.lang.security.audit.unknown-value-with-script-tag.unknown-value-with-script-tag -- hostile test input
    const hostile = { url: "https://x/</script><script>alert(1)</script>", n: "a&b>c " };
    const out = serializeJsonLd(hostile);
    assert.ok(!out.includes("<"));
    assert.ok(!out.includes(">"));
    assert.ok(!out.includes("&"));
    assert.ok(!out.includes(" "));
    assert.deepEqual(JSON.parse(out), hostile);
  });

  it("is written only by the JsonLd component", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (name !== "__tests__") walk(path);
        } else if (path.endsWith(".tsx")) {
          const text = readFileSync(path, "utf8");
          if (text.includes("application/ld+json") && path !== join("src", "components", "json-ld.tsx")) offenders.push(path);
        }
      }
    };
    walk("src");
    assert.deepEqual(offenders, []);
  });
});
