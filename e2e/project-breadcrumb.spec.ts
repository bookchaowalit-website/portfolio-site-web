import { expect, test } from "@playwright/test";

// The project detail breadcrumb must keep the page's own locale: Home and the
// "Projects" crumb go to /th/... on the Thai page and /en/... on the English one.
const cases = [
  { locale: "en", projects: "/en/projects", home: "/en", crumb: "Projects" },
  { locale: "th", projects: "/th/projects", home: "/th", crumb: "โปรเจกต์" },
] as const;

for (const c of cases) {
  test(`${c.locale} project detail breadcrumb links stay in ${c.locale}`, async ({ page }) => {
    await page.goto(`/${c.locale}/projects/services`);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link", { name: c.crumb, exact: true })).toHaveAttribute("href", c.projects);
    await expect(crumbs.locator("a").first()).toHaveAttribute("href", c.home);
  });
}
