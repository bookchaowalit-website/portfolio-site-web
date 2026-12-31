// Contact lead: off by default, sends only the listed fields, never throws, never logs personal data.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";

import { contactLeadsEnabled, recordContactLead } from "../contact-lead.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8");

const ON = {
  CONTACT_LEADS_ENABLED: "true",
  LEADS_API_URL: "https://leads.example.test/leads",
  LEADS_API_TOKEN: "test-token",
};
// Made-up person.
const LEAD = { name: "Somchai Example", email: "somchai@example.test", subject: "Quote", message: "private words" };
const PRIVATE = /Somchai|example\.test|Quote|private words|test-token/;

const savedWarn = console.warn;
let logged: string[];
beforeEach(() => {
  logged = [];
  console.warn = (...parts: unknown[]) => void logged.push(parts.map(String).join(" "));
});
afterEach(() => {
  console.warn = savedWarn;
});

describe("contact lead", () => {
  it("is off, with no request, unless the switch, an https URL and a token are all set", async () => {
    for (const env of [
      {},
      { ...ON, CONTACT_LEADS_ENABLED: undefined },
      { ...ON, CONTACT_LEADS_ENABLED: "1" },
      { ...ON, LEADS_API_TOKEN: " " },
      { ...ON, LEADS_API_URL: undefined },
      { ...ON, LEADS_API_URL: "leads" },
      { ...ON, LEADS_API_URL: "http://leads.example.test/leads" },
    ]) {
      assert.equal(contactLeadsEnabled(env), false, JSON.stringify(env));
      const result = await recordContactLead(LEAD, {
        env,
        fetch: async () => assert.fail("no request may be made"),
      });
      assert.deepEqual(result, { ok: false, reason: "off" });
    }
    assert.equal(contactLeadsEnabled(ON), true);
  });

  it("posts the source and the four form fields, and nothing else it is given", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const extra = { ...LEAD, turnstileToken: "t", ip: "192.0.2.1" };
    const result = await recordContactLead(extra, {
      env: ON,
      fetch: async (url, init) => {
        calls.push({ url, init });
        return new Response("{}", { status: 201 });
      },
    });
    assert.deepEqual(result, { ok: true });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, ON.LEADS_API_URL);
    assert.equal(calls[0].init?.redirect, "error");
    assert.equal(new Headers(calls[0].init?.headers).get("authorization"), "Bearer test-token");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { source: "portfolio-contact", ...LEAD });
    assert.deepEqual(logged, []);
  });

  it("does not throw on a refusal, a dead host or a hang, and logs only a fixed reason", async () => {
    const hang = (_: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        // Keeps the process alive: the timeout signal's own timer does not.
        const alive = setTimeout(() => {}, 5000);
        init?.signal?.addEventListener("abort", () => {
          clearTimeout(alive);
          reject(init.signal?.reason);
        });
      });
    const cases = [
      { fetch: async () => new Response(JSON.stringify(LEAD), { status: 500 }), reason: "status 500" },
      {
        fetch: async () => {
          throw new Error(`connect ECONNREFUSED ${ON.LEADS_API_URL} ${LEAD.email}`);
        },
        reason: "request failed",
      },
      { fetch: hang, reason: "timeout" },
    ];
    for (const { fetch, reason } of cases) {
      assert.deepEqual(await recordContactLead(LEAD, { env: ON, fetch, timeoutMs: 20 }), { ok: false, reason });
    }
    assert.deepEqual(logged, cases.map(({ reason }) => `contact lead not saved (${reason})`));
    assert.doesNotMatch(logged.join("\n"), PRIVATE);
  });
});

describe("contact route and privacy text", () => {
  it("the route logs fixed text, or the kind of an error, never a value from the form or a reply", () => {
    // Production builds strip console calls, so a running server cannot show this.
    const calls = read("src/app/api/contact/route.ts").match(/console\.\w+\([^\n]*/g) ?? [];
    assert.ok(calls.length > 0);
    for (const call of calls) {
      assert.match(call, /^console\.\w+\('[^'$]*'(, (error\.name|error instanceof Error \? error\.name : 'unknown'))?\);$/);
    }
  });

  it("both languages say what the CRM keeps, and the page shows it by the same switch", () => {
    const page = read("src/app/[locale]/privacy/page.tsx");
    assert.match(page, /contactLeadsEnabled\(\)/);
    for (const locale of ["en", "th"]) {
      const { data_collection, data_usage } = JSON.parse(read(`messages/${locale}.json`)).privacy.general;
      assert.match(data_collection.contact_lead, /CRM/);
      assert.ok(data_usage.follow_up);
    }
  });
});
