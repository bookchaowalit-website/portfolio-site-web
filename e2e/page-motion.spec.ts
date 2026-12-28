import { test, expect } from '@playwright/test';

// Every page is drawn in place: nothing waits hidden, moves or grows while the page loads
// (PageTransition and Footer switch entry animations off).
const pages = [
  '',
  '/about',
  '/about/creative',
  '/about/fitness',
  '/about/growth',
  '/about/journey',
  '/about/trading',
  '/atlas',
  '/blog',
  '/colophon',
  '/contact',
  '/live-systems',
  '/now',
  '/projects',
  '/projects/domains',
  '/services',
  '/testimonials',
  '/uses',
];

for (const locale of ['th', 'en']) {
  for (const path of pages) {
    test(`/${locale}${path} is complete before any script runs`, async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`/${locale}${path}`);
      await expect(page.locator('main h1').first()).toBeAttached();
      const waiting = await page.locator('main, footer').evaluateAll((roots) =>
        roots
          .flatMap((root) => [root, ...root.querySelectorAll('[style]')])
          .filter((el) => {
            const style = getComputedStyle(el);
            return style.opacity === '0' || style.transform.startsWith('matrix(0, 0, 0, 0');
          })
          .map((el) => `${el.tagName} ${el.getAttribute('style')}`),
      );
      expect(waiting).toEqual([]);
      // A part sent after the page leaves a marker that a script swaps later.
      await expect(page.locator('main template[id^="B:"]')).toHaveCount(0);
      await context.close();
    });

    test(`/${locale}${path} does not move while it starts`, async ({ page }) => {
      await page.addInitScript((watchPushes) => {
        const last = new Map<Element, string>();
        const moved = new Set<string>();
        Object.assign(window, { movedParts: moved });
        // Parts pushed aside by something that arrives late, the top menu included. Thai pages only:
        // the English ones swap in their handwriting font just after the first paint.
        if (watchPushes) new PerformanceObserver((list) => {
          for (const shift of list.getEntries() as (PerformanceEntry & { sources: { node?: Node }[] })[]) {
            moved.add(`pushed: ${shift.sources.map(({ node }) => (node?.textContent ?? '').trim().slice(0, 30)).join(' / ')}`);
          }
        }).observe({ type: 'layout-shift', buffered: true });
        const look = () => {
          requestAnimationFrame(look);
          // Only what a visitor can see counts: before the first paint the styles are still loading.
          if (!performance.getEntriesByType('paint').length) return;
          for (const el of document.querySelectorAll('main [style], footer [style]')) {
            // The typing cursor on the home page blinks on purpose.
            if (el.closest('[data-motion-loop]')) continue;
            const style = getComputedStyle(el);
            const now = `${style.opacity} ${style.transform}`;
            const before = last.get(el);
            if (before !== undefined && before !== now) {
              moved.add(`${el.tagName} "${(el.textContent ?? '').trim().slice(0, 30)}"`);
            }
            last.set(el, now);
          }
        };
        requestAnimationFrame(look);
      }, locale === 'th');
      // On a local address the data demo asks the local APIs; visitors only get the samples.
      await page.goto(`/${locale}${path}${path === '/live-systems' ? '?fixtures=1' : ''}`);
      await page.waitForTimeout(2000);
      const moved = await page.evaluate(() => [...(window as unknown as { movedParts: Set<string> }).movedParts]);
      expect(moved).toEqual([]);
    });
  }

  test(`/${locale}: a page opened from a link comes in as one piece`, async ({ page }) => {
    await page.goto(`/${locale}/services`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => {
      const last = new Map<Element, string>();
      const moved = new Set<string>();
      Object.assign(window, { movedParts: moved });
      const look = () => {
        requestAnimationFrame(look);
        // The first child of main is PageTransition, which fades the whole page in.
        for (const el of document.querySelectorAll('main > * [style]')) {
          const style = getComputedStyle(el);
          const now = `${style.opacity} ${style.transform}`;
          if (last.has(el) && last.get(el) !== now) moved.add(`${el.tagName} "${(el.textContent ?? '').trim().slice(0, 30)}"`);
          last.set(el, now);
        }
      };
      look();
    });
    for (const path of ['/about', '/contact', '/blog']) {
      // Clicked from code: a real pointer would rest on the new page's title and start its hover effect.
      await page.locator(`footer a[href="/${locale}${path}"]`).first().evaluate((link) => (link as HTMLElement).click());
      await page.waitForURL(`**/${locale}${path}`);
      await page.waitForTimeout(1200);
    }
    const moved = await page.evaluate(() => [...(window as unknown as { movedParts: Set<string> }).movedParts]);
    expect(moved).toEqual([]);
  });
}

test('the Atlas graph does not jump on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { graphFrames: seen });
    const look = () => {
      requestAnimationFrame(look);
      const graph = document.querySelector('main svg[viewBox^="0 0 380"], main svg[viewBox^="0 0 900"]');
      if (!graph || !performance.getEntriesByType('paint').length) return;
      seen.add(`height ${Math.round(graph.getBoundingClientRect().height)}`);
      if (getComputedStyle(graph).visibility === 'visible') seen.add(`layout ${graph.getAttribute('viewBox')}`);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/th/atlas');
  await page.waitForTimeout(2000);
  const seen = await page.evaluate(() => [...(window as unknown as { graphFrames: Set<string> }).graphFrames]);
  expect(seen).toHaveLength(2);
  expect(seen).toContain('layout 0 0 380 380');
});
