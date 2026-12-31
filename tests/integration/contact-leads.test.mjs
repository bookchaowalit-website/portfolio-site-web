// The contact form of the built site with stand-ins for the mail service and the leads API.
// The person is made up and both stand-ins run on this machine, so nothing leaves it.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, beforeEach, describe, it } from "node:test";

import { postJson, startSite } from "../support/server.mjs";

const message = {
  name: "Somchai Example",
  email: "somchai@example.com",
  subject: "Website quote",
  message: "A made-up message",
};

/** A local service that keeps what it is sent; `reply` decides the answer, null means it hangs. */
async function standIn() {
  const service = { received: [], reply: { status: 200, body: { id: "test-id" } } };
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    service.received.push({ authorization: request.headers.authorization, body: JSON.parse(body) });
    if (!service.reply) return;
    response.writeHead(service.reply.status, { "content-type": "application/json" });
    response.end(JSON.stringify(service.reply.body));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  service.url = `http://127.0.0.1:${server.address().port}`;
  service.stop = () =>
    new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  return service;
}

const until = async (check) => {
  const deadline = Date.now() + 5000;
  while (!check() && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 20));
  assert.ok(check(), "timed out");
};

let mail;
let leads;
let on;
let off;
let down;
before(async () => {
  [mail, leads] = await Promise.all([standIn(), standIn()]);
  // A port that was free a moment ago: nothing answers there.
  const gone = await standIn();
  await gone.stop();
  const base = {
    VERCEL_ENV: "preview", // the bot check is skipped there
    RESEND_API_KEY: "re_test",
    RESEND_FROM: "Contact Form <contact@example.com>",
    RESEND_BASE_URL: mail.url,
    CONTACT_EMAIL: "owner@example.com",
    LEADS_API_URL: `${leads.url}/leads`,
    LEADS_API_TOKEN: "test-token",
  };
  [on, off, down] = await Promise.all([
    startSite({ ...base, CONTACT_LEADS_ENABLED: "true" }),
    startSite(base),
    startSite({ ...base, CONTACT_LEADS_ENABLED: "true", LEADS_API_URL: `${gone.url}/leads` }),
  ]);
});
after(() => Promise.all([on, off, down, mail, leads].map((service) => service?.stop())));
beforeEach(() => {
  mail.received.length = 0;
  leads.received.length = 0;
  mail.reply = { status: 200, body: { id: "test-id" } };
  leads.reply = { status: 201, body: {} };
});

const submit = (site, extra = {}) => postJson(`${site.base}/api/contact`, { ...message, ...extra });

async function assertEmailed(response) {
  assert.equal(response.status, 200);
  assert.equal((await response.json()).success, true);
  assert.equal(mail.received.length, 1);
  assert.equal(mail.received[0].body.reply_to, message.email);
  assert.match(mail.received[0].body.html, /A made-up message/);
}

describe("contact form and the leads API", () => {
  it("emails the message and saves one lead with its source", async () => {
    await assertEmailed(await submit(on, { locale: "th" }));
    await until(() => leads.received.length > 0);
    assert.deepEqual(leads.received, [
      { authorization: "Bearer test-token", body: { source: "portfolio-contact", ...message } },
    ]);
  });

  it("still emails the message when the leads API is down", async () => {
    await assertEmailed(await submit(down));
  });

  it("still emails the message when the leads API answers with an error", async () => {
    leads.reply = { status: 500, body: { error: "broken" } };
    await assertEmailed(await submit(on));
    await until(() => leads.received.length === 1);
  });

  it("does not keep the visitor waiting when the leads API hangs", async () => {
    leads.reply = null;
    const started = Date.now();
    await assertEmailed(await submit(on));
    assert.ok(Date.now() - started < 4000, "answered before the 5 second limit of the leads call");
    await until(() => leads.received.length === 1);
  });

  it("saves no lead for a message that was not delivered or not valid", async () => {
    mail.reply = { status: 422, body: { name: "validation_error", message: "refused" } };
    assert.equal((await submit(on)).status, 500);
    assert.equal((await submit(on, { email: "nobody" })).status, 400);
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.deepEqual(leads.received, []);
  });

  it("saves nothing while the switch is not set, and the privacy page does not mention a CRM", async () => {
    await assertEmailed(await submit(off));
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.deepEqual(leads.received, []);
    for (const locale of ["en", "th"]) {
      const page = await (await fetch(`${off.base}/${locale}/privacy`)).text();
      assert.doesNotMatch(page.replace(/<script[\s\S]*?<\/script>/g, ""), /CRM/, locale);
    }
  });

  it("prints nothing about the person or the token", () => {
    for (const site of [on, off, down]) {
      assert.doesNotMatch(site.output(), /Somchai|somchai@|Website quote|made-up message|test-token/);
    }
  });
});
