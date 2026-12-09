// Anti-scraping plan L6 (2026-11-29): the contact and newsletter endpoints accept a submission only
// with a Cloudflare Turnstile token that siteverify accepts for one of our hostnames.
import assert from "node:assert/strict";
import { test } from "node:test";

import { clientIp, verifyTurnstile } from "../turnstile.ts";

type Call = { url: string; body: URLSearchParams };

function fakeFetch(reply: unknown, calls: Call[] = [], status = 200) {
  return async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), body: new URLSearchParams(String(init?.body ?? "")) });
    return new Response(JSON.stringify(reply), { status, headers: { "content-type": "application/json" } });
  };
}

const prod = { TURNSTILE_SECRET_KEY: "secret-1", VERCEL_ENV: "production", NODE_ENV: "production" };

test("a token siteverify accepts for our hostname passes, and the secret and ip are sent", async () => {
  const calls: Call[] = [];
  const result = await verifyTurnstile("tok", "203.0.113.9", {
    env: prod,
    fetch: fakeFetch({ success: true, hostname: "bookchaowalit.com" }, calls),
  });
  assert.deepEqual(result, { ok: true });
  assert.equal(calls[0].url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(calls[0].body.get("secret"), "secret-1");
  assert.equal(calls[0].body.get("response"), "tok");
  assert.equal(calls[0].body.get("remoteip"), "203.0.113.9");
});

test("a missing or oversized token is refused without calling Cloudflare", async () => {
  const calls: Call[] = [];
  for (const token of [undefined, "", 42, "x".repeat(2049)]) {
    const result = await verifyTurnstile(token, null, { env: prod, fetch: fakeFetch({ success: true }, calls) });
    assert.equal(result.ok, false);
  }
  assert.equal(calls.length, 0);
});

test("siteverify failure, a foreign hostname, a bad status or a network error is refused", async () => {
  const cases = [
    fakeFetch({ success: false, "error-codes": ["invalid-input-response"] }),
    fakeFetch({ success: true, hostname: "evil.example" }),
    fakeFetch({ success: true, hostname: "bookchaowalit.com" }, [], 500),
    async () => {
      throw new Error("network down");
    },
  ];
  for (const fetch of cases) {
    const result = await verifyTurnstile("tok", null, { env: prod, fetch });
    assert.equal(result.ok, false);
  }
});

test("our subdomains count as our hostname", async () => {
  for (const hostname of ["bookchaowalit.com", "www.bookchaowalit.com", "portfolio.bookchaowalit.com"]) {
    const result = await verifyTurnstile("tok", null, { env: prod, fetch: fakeFetch({ success: true, hostname }) });
    assert.deepEqual(result, { ok: true }, hostname);
  }
  const lookalike = await verifyTurnstile("tok", null, {
    env: prod,
    fetch: fakeFetch({ success: true, hostname: "bookchaowalit.com.evil.example" }),
  });
  assert.equal(lookalike.ok, false);
});

test("without a secret, production refuses (fail closed) and local development skips the check", async () => {
  const refused = await verifyTurnstile("tok", null, { env: { VERCEL_ENV: "production", NODE_ENV: "production" } });
  assert.deepEqual(refused, { ok: false, reason: "not-configured" });
  const local = await verifyTurnstile(undefined, null, { env: { NODE_ENV: "development" } });
  assert.deepEqual(local, { ok: true, skipped: true });
  const preview = await verifyTurnstile(undefined, null, { env: { VERCEL_ENV: "preview", NODE_ENV: "production" } });
  assert.deepEqual(preview, { ok: true, skipped: true });
  // Self-hosted production (no VERCEL_ENV) also refuses.
  const selfHosted = await verifyTurnstile("tok", null, { env: { NODE_ENV: "production" } });
  assert.deepEqual(selfHosted, { ok: false, reason: "not-configured" });
});

test("clientIp prefers Cloudflare's header, then the first forwarded address", () => {
  assert.equal(clientIp(new Headers({ "cf-connecting-ip": "198.51.100.1", "x-forwarded-for": "10.0.0.1" })), "198.51.100.1");
  assert.equal(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" })), "203.0.113.5");
  assert.equal(clientIp(new Headers()), null);
});
