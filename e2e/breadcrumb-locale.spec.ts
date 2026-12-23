import { expect, test } from "@playwright/test";

// Breadcrumb links must keep the page's locale and never double it (/en/en/about was a 404).
const pages = ["about/journey", "about/growth", "about/fitness", "about/creative", "about/trading", "blog/tags/mcp", "now", "live-systems"];

for (const locale of ["en", "th"]) {
  for (const path of pages) {
    test(`/${locale}/${path} breadcrumb links stay in ${locale}`, async ({ page }) => {
      await page.goto(`/${locale}/${path}`);
      const hrefs = await page.getByRole("navigation", { name: "Breadcrumb" }).locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) expect(href).toMatch(new RegExp(`^/${locale}(/(?!en(/|$)|th(/|$)).*)?$`));
    });
  }
}
