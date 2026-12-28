import { test, expect } from '@playwright/test';

// The contact page is drawn in place: nothing waits hidden, moves or grows while the page loads.
for (const locale of ['th', 'en']) {
  test(`${locale}: the contact page is complete before any script runs`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`/${locale}/contact`);
    await expect(page.locator('main h1')).toBeVisible();
    const waiting = await page.locator('main').evaluate((main) =>
      [main, ...main.querySelectorAll('*')]
        .filter((el) => {
          const style = getComputedStyle(el);
          return style.opacity === '0' || style.transform.startsWith('matrix(0, 0, 0, 0');
        })
        .map((el) => `${el.tagName} ${el.getAttribute('style')}`),
    );
    expect(waiting).toEqual([]);
    await context.close();
  });

  test(`${locale}: the contact page does not move while it starts`, async ({ page }) => {
    await page.addInitScript(() => {
      const seen = new Set<string>();
      Object.assign(window, { contactFrames: seen });
      const look = () => {
        const parts = ['h1 span', '.sticky-note', '.section-rule h2'].map((q) => document.querySelector(`main ${q}`));
        if (parts.every(Boolean)) {
          seen.add(parts.map((el) => `${getComputedStyle(el!).opacity} ${getComputedStyle(el!).transform}`).join(' | '));
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goto(`/${locale}/contact`);
    await page.waitForTimeout(2500);
    const frames = await page.evaluate(() => [...(window as unknown as { contactFrames: Set<string> }).contactFrames]);
    expect(frames).toHaveLength(1);
  });
}
