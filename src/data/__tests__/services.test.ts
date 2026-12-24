import assert from "node:assert/strict";
import { test } from "node:test";
import { getServices } from "../services.ts";

for (const locale of ["en", "th"]) {
  test(`every ${locale} service states its price, time and limits`, () => {
    const { services, proof } = getServices(locale);
    assert.equal(new Set(services.map((s) => s.id)).size, services.length);
    for (const s of services) {
      for (const field of [s.name, s.summary, s.price, s.time, s.excludes]) assert.ok(field.trim(), s.id);
      assert.ok(s.includes.length >= 3, s.id);
    }
    for (const p of proof) assert.ok(p.href.startsWith("https://"));
  });
}

test("prices use the currency of the page", () => {
  assert.ok(getServices("en").services.every((s) => !/THB|baht|฿/i.test(s.price)));
  assert.ok(getServices("th").services.every((s) => s.price.includes("บาท")));
});

test("an unknown locale falls back to English", () => {
  assert.equal(getServices("fr").title, "Services");
});
