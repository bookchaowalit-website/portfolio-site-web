import { expect, test } from "@playwright/test";

// The featured post must fit a 375 px phone: no sideways scroll, and no "100" claim in its title.
test("featured blog post does not overflow horizontally at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/en/blog/building-100-micro-frontends");
  // Let hydration finish: the table of contents is client-rendered.
  await page.waitForLoadState("networkidle");
  await expect.soft(page.getByRole("heading", { level: 1 })).not.toContainText("100");

  const widths = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(widths.scroll).toBeLessThanOrEqual(widths.client);
});
