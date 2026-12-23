import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getFeaturedTestimonials, publishedTestimonials, testimonials } from "../testimonials.ts";

describe("testimonials", () => {
  it("publishes only entries the owner confirmed", () => {
    assert.ok(testimonials.every((testimonial) => testimonial.confirmed === true));
    assert.ok(publishedTestimonials.every((testimonial) => testimonial.confirmed === true));
    assert.ok(getFeaturedTestimonials(100).every((testimonial) => testimonial.confirmed === true));
  });
});
