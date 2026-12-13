// Newsletter sign-up: Kit first, Resend second, nothing configured means no fake success.
import assert from "node:assert/strict";
import { test } from "node:test";

import { isValidEmail, newsletterProvider, subscribe, subscribeKit } from "../newsletter.ts";

type Call = { url: string; init: RequestInit };

function fakeFetch(statuses: number[], calls: Call[]): typeof fetch {
  let i = 0;
  return (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const status = statuses[i++] ?? 200;
    return new Response(JSON.stringify({}), { status });
  }) as typeof fetch;
}

test("provider: Kit wins, then Resend, else none", () => {
  assert.equal(newsletterProvider({ KIT_API_KEY: "k", KIT_FORM_ID: "1", RESEND_API_KEY: "r", RESEND_AUDIENCE_ID: "a" }), "kit");
  assert.equal(newsletterProvider({ KIT_API_KEY: "k" }), null);
  assert.equal(newsletterProvider({ RESEND_API_KEY: "r", RESEND_AUDIENCE_ID: "a" }), "resend");
  assert.equal(newsletterProvider({}), null);
});

test("email check", () => {
  assert.ok(isValidEmail("a@b.co"));
  for (const bad of ["", "a@b", "a b@c.d", "@b.co", 42, null, `${"a".repeat(250)}@b.co`]) {
    assert.equal(isValidEmail(bad), false, String(bad));
  }
});

test("Kit: creates the subscriber, then adds it to the form", async () => {
  const calls: Call[] = [];
  const result = await subscribeKit("a@b.co", "key", "123", fakeFetch([201, 201], calls));
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(calls.map((c) => c.url), [
    "https://api.kit.com/v4/subscribers",
    "https://api.kit.com/v4/forms/123/subscribers",
  ]);
  for (const c of calls) {
    assert.equal((c.init.headers as Record<string, string>)["X-Kit-Api-Key"], "key");
    assert.deepEqual(JSON.parse(String(c.init.body)), { email_address: "a@b.co" });
  }
});

test("Kit: a failed create stops before the form call", async () => {
  const calls: Call[] = [];
  const result = await subscribeKit("a@b.co", "key", "123", fakeFetch([422], calls));
  assert.deepEqual(result, { ok: false, status: 422 });
  assert.equal(calls.length, 1);
});

test("nothing configured: no call, not ok", async () => {
  const calls: Call[] = [];
  const result = await subscribe("a@b.co", {}, fakeFetch([], calls));
  assert.equal(result.ok, false);
  assert.equal(calls.length, 0);
});
