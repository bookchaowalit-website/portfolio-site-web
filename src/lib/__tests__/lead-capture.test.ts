import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { captureLead, leadCaptureEnabled, leadPagePath, leadPayload, leadUtm } from "../lead-capture.ts";
import { createAnalytics, sanitizeProps, utmProps, type AnalyticsAdapter, type AnalyticsConfig } from "../browser-analytics.ts";

// Task #1254 acceptance, website side: G1 (no request before consent or after Decline), G3 (Decline stops
// the events at once), G4 (no personal data in what is sent), G7 (CRM down: the mail stays, no generate_lead).
// The events are named here for the catalog test: lead_form_submit, generate_lead.

const ON = { LEADS_CAPTURE_ENABLED: "true", LEADS_CAPTURE_URL: "https://crm.example.test/api/v1/crm/agency/lead-capture", LEADS_CAPTURE_TOKEN: "synthetic-credential-for-tests-only-0000000000" };
const input = {
  name: "ผู้ทดสอบ", email: "Test.Person@Example.test", subject: "ทดสอบ", message: "ข้อความสมมติสำหรับการทดสอบ",
  locale: "th", pagePath: "/th/contact?email=leak@example.test", utm: { utm_source: "line_oa", utm_medium: "chat", utm_campaign: "Trial_2027", utm_content: "button_top", utm_term: "x" },
  marketingConsent: false,
};
// Collects what the code logs while the test body runs (restored at the end of that test).
async function captureWarnings(body: () => Promise<void>): Promise<string> {
  const lines: string[] = [];
  const realWarn = console.warn;
  console.warn = (...args: unknown[]) => void lines.push(args.map(String).join(" "));
  try {
    await body();
  } finally {
    console.warn = realWarn;
  }
  return lines.join("\n");
}

describe("lead capture switch", () => {
  it("is off unless the switch, an https address and a credential are all set", () => {
    assert.equal(leadCaptureEnabled({}), false);
    assert.equal(leadCaptureEnabled({ ...ON, LEADS_CAPTURE_ENABLED: "yes" }), false);
    assert.equal(leadCaptureEnabled({ ...ON, LEADS_CAPTURE_URL: "http://crm.example.test/x" }), false);
    assert.equal(leadCaptureEnabled({ ...ON, LEADS_CAPTURE_TOKEN: "  " }), false);
    assert.equal(leadCaptureEnabled({ ...ON, LEADS_CAPTURE_URL: "https://user:pw@crm.example.test/x" }), false);
    assert.equal(leadCaptureEnabled(ON), true);
    assert.equal(leadCaptureEnabled({ ...ON, LEADS_CAPTURE_URL: "http://localhost:3300/x" }), true);
  });

  it("switched off: nothing is sent and the mail path does not depend on it", async () => {
    let called = false;
    const taken = await captureLead(input, { env: {}, fetchImpl: async () => { called = true; return new Response(null, { status: 201 }); } });
    assert.equal(taken, false);
    assert.equal(called, false);
  });
});

describe("lead payload", () => {
  it("carries the agreed fields, without the query, the e-mail in the path or any extra key", () => {
    const payload = leadPayload(input) as Record<string, unknown>;
    assert.deepEqual(Object.keys(payload).sort(), [
      "attribution", "company", "consent", "email", "lang", "marketing_consent", "name", "need", "notice_version",
      "page_path", "product", "submission_id", "test", "vertical",
    ]);
    assert.equal(payload.page_path, "/th/contact");
    assert.equal(payload.email, "test.person@example.test");
    assert.equal(payload.consent, true);
    assert.equal(payload.test, false);
    assert.equal(payload.marketing_consent, false);
    assert.equal(payload.notice_version, "portfolio-contact-th-v1");
    assert.equal(leadPayload({ ...input, locale: "en" }).notice_version, "portfolio-contact-en-v1");
    assert.deepEqual(payload.attribution, { utm_source: "line_oa", utm_medium: "chat", utm_campaign: "trial_2027", utm_content: "button_top" });
    assert.match(String(payload.submission_id), /^[A-Za-z0-9_-]{16,100}$/);
  });

  it("drops unsafe campaign tags and paths; the message is cut to the CRM limit", () => {
    assert.deepEqual(leadUtm({ utm_source: "a@b.co", utm_medium: "x y", utm_campaign: "ok-1" }), { utm_campaign: "ok-1" });
    assert.equal(leadPagePath("/a@b.co/x"), "/contact");
    assert.equal(leadPagePath("/th/price?x=1#y"), "/th/price");
    const long = leadPayload({ ...input, message: "x".repeat(2000) }) as { need: string };
    assert.ok(long.need.length <= 600);
  });
});

describe("captureLead (G7: the CRM is down or slow)", () => {
  it("takes the lead only on a received answer", async () => {
    const seen: { url: string; auth: string | null; body: string }[] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen.push({ url, auth: new Headers(init.headers).get("Authorization"), body: String(init.body) });
      return new Response(JSON.stringify({ status: "received" }), { status: 201 });
    }) as typeof fetch;
    assert.equal(await captureLead(input, { env: ON, fetchImpl }), true);
    assert.equal(seen[0].url, ON.LEADS_CAPTURE_URL);
    assert.equal(seen[0].auth, `Bearer ${ON.LEADS_CAPTURE_TOKEN}`);
    assert.ok(!seen[0].body.includes("leak@example.test"));
  });

  it("is not taken on a refusal, a network error or a timeout, and logs only a fixed reason", async () => {
    let started = 0;
    const text = await captureWarnings(async () => {
      const refused = (async () => new Response(JSON.stringify({ error: {} }), { status: 503 })) as typeof fetch;
      assert.equal(await captureLead(input, { env: ON, fetchImpl: refused }), false);
      const broken = (async () => { throw new TypeError("connect ECONNREFUSED 10.0.0.1 secret-host"); }) as typeof fetch;
      assert.equal(await captureLead(input, { env: ON, fetchImpl: broken }), false);
      const slow = ((_: string, init: RequestInit) => new Promise((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
      })) as typeof fetch;
      started = Date.now();
      assert.equal(await captureLead(input, { env: ON, fetchImpl: slow, timeoutMs: 50 }), false);
    });
    assert.ok(Date.now() - started < 1000);
    assert.match(text, /not taken \(status 503\)/);
    assert.match(text, /not taken \(request failed\)/);
    assert.match(text, /not taken \(timeout\)/);
    assert.ok(!text.includes("Test.Person"), "no personal data in logs");
    assert.ok(!text.includes(ON.LEADS_CAPTURE_TOKEN), "no credential in logs");
    assert.ok(!text.includes("secret-host"), "no fetch detail in logs");
  });
});

describe("consent-gated analytics (G1, G3, G4)", () => {
  const config: AnalyticsConfig = { key: "phc_synthetic", host: "https://eu.i.posthog.com" };
  const memory = () => {
    const values = new Map<string, string>();
    return { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => void values.set(k, v), removeItem: (k: string) => void values.delete(k) };
  };
  const cookies = (initial: string | null = null) => {
    let value = initial;
    return { get: () => value, set: (_n: string, v: string) => void (value = v) };
  };
  const adapterWith = () => {
    const sent: string[] = [];
    const adapter: AnalyticsAdapter = {
      track: (event) => void sent.push(event), identify: () => {}, page: () => {}, optOut: () => {}, reset: () => {},
    };
    return { sent, adapter };
  };

  it("G1: nothing is loaded before the visitor chooses, nor after Decline", async () => {
    const { adapter, sent } = adapterWith();
    let loads = 0;
    const analytics = createAnalytics({ config, storage: memory(), cookies: cookies(), load: async () => { loads++; return adapter; } });
    analytics.track("lead_form_submit", { lang: "th", page_path: "/th/contact", ...utmProps("") });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(loads, 0);
    analytics.setConsent("denied");
    analytics.track("generate_lead", { lang: "th", page_path: "/th/contact", ...utmProps("") });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(loads, 0);
    assert.deepEqual(sent, []);
  });

  it("G3: after Decline the events stop at once, also on a new page load", async () => {
    const { adapter, sent } = adapterWith();
    const store = memory();
    const jar = cookies();
    const first = createAnalytics({ config, storage: store, cookies: jar, load: async () => adapter });
    first.setConsent("granted");
    first.track("lead_form_submit", { lang: "en", page_path: "/en/contact", ...utmProps("?utm_source=linkedin") });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(sent.length, 1);
    first.setConsent("denied");
    first.track("generate_lead", { lang: "en", page_path: "/en/contact", ...utmProps("") });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(sent.length, 1);
    const later = createAnalytics({ config, storage: store, cookies: jar, load: async () => adapter });
    later.track("generate_lead", { lang: "en", page_path: "/en/contact", ...utmProps("") });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(sent.length, 1);
  });

  it("G4: the lead events carry only the allow-listed fields; an e-mail or a query never gets through", () => {
    const ok = sanitizeProps("lead_form_submit", { lang: "th", page_path: "/th/contact", ...utmProps("?utm_source=line_oa") });
    assert.ok(ok);
    assert.equal(ok!.utm_source, "line_oa");
    assert.equal(ok!.utm_medium, "unknown");
    assert.equal(sanitizeProps("lead_form_submit", { lang: "th", page_path: "/th/contact?email=a@b.co", ...utmProps("") }), null);
    assert.equal(sanitizeProps("lead_form_submit", { lang: "th", page_path: "/th/contact", ...utmProps("?utm_source=a@b.co") })!.utm_source, "unknown");
    assert.equal(sanitizeProps("generate_lead", { lang: "th", page_path: "/th/contact", name: "ผู้ทดสอบ", ...utmProps("") })!.name, undefined);
    assert.equal(sanitizeProps("lead_form_submit", { lang: "fr", page_path: "/fr", ...utmProps("") }), null);
    const numericCampaign = utmProps("?utm_campaign=202701202701");
    assert.equal(numericCampaign.utm_campaign, "unknown");
  });
});

describe("contact form and route", () => {
  const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

  it("counts nothing new while the switch is off", () => {
    const tracked = read("src/components/contact-client.tsx").split("\n").filter((line) => line.includes("analytics.track("));
    assert.equal(tracked.length, 2);
    for (const line of tracked) assert.match(line, /if \(leadCapture\b/);
  });

  it("sends the mail first, and the CRM copy only with the visitor's yes", () => {
    const route = read("src/app/api/contact/route.ts");
    assert.match(route, /leadRequested = leadCaptureEnabled\(\) && body\.leadConsent === true/);
    assert.doesNotMatch(route, /LEAD_CONSENT_REQUIRED/);
    assert.ok(route.indexOf("emails.send(") < route.indexOf("if (error)"));
    assert.ok(route.indexOf("if (error)") < route.indexOf("await captureLead("));
  });
});

describe("privacy page", () => {
  it("tells about the CRM copy only while lead capture is on, in both languages", () => {
    const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
    const page = read("src/app/[locale]/privacy/page.tsx");
    assert.match(page, /const savesLeads = leadCaptureEnabled\(\)/);
    assert.match(page, /savesLeads \? 'general\.data_collection\.contact_lead'/);
    for (const locale of ["en", "th"]) {
      const { data_collection, data_usage } = JSON.parse(read(`messages/${locale}.json`)).privacy.general;
      assert.match(data_collection.contact_lead, /CRM/);
      assert.ok(data_usage.follow_up);
    }
  });
});
