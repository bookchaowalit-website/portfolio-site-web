import { test, expect } from '@playwright/test';
import { pages } from './page-list';

// No page scrolls sideways on a small phone.
for (const width of [320, 360]) {
  for (const locale of ['th', 'en']) {
    for (const path of pages) {
      test(`/${locale}${path} fits a ${width}px window`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height: 800 } });
        const page = await context.newPage();
        await page.goto(`/${locale}${path}`);
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await context.close();
      });
    }
  }
}

test('the longest Colophon heading stays on one line on a small phone', async ({ browser }) => {
  for (const width of [320, 360, 375, 390, 414]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto('/th/colophon');
    // A scroll bar that takes room makes the column narrower than the window says.
    await page.addStyleTag({ content: 'html { padding-right: 15px }' });
    await page.evaluate(() => document.fonts.ready);
    const lines = await page.getByRole('heading', { name: 'Internationalization' }).evaluate((h) => {
      const text = document.createRange();
      text.selectNodeContents(h);
      return new Set([...text.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    expect(lines, `${width}px`).toBe(1);
    await context.close();
  }
});
