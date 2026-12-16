import { expect, test } from "@playwright/test";

// PORTFOLIO-SITE-WEB-1/-2: a failed fetch of /sw.js must not throw on the page, and a normal
// load must still register the worker at the site root.
test("a failed /sw.js fetch does not throw on the page", async ({ page }) => {
  // Playwright's route() does not see the worker script fetch, so make register() reject the
  // way the browser does when the script cannot be fetched (the error seen in Sentry).
  await page.addInitScript(() => {
    ServiceWorkerContainer.prototype.register = () =>
      Promise.reject(new TypeError("Failed to register a ServiceWorker: An unknown error occurred when fetching the script."));
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/en");
  await page.waitForLoadState("load");
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test("the service worker still registers on a normal load", async ({ page }) => {
  await page.goto("/en");
  await expect
    .poll(() =>
      page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope ?? null),
    )
    .toMatch(/\/$/);
});
