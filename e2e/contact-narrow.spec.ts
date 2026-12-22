import { test, expect, type Page } from '@playwright/test';

// Task t445 (Accessibility Desk): the contact form at a 320 x 800 window, in both languages.
// Nothing here presses the send button, so no message is ever sent.
//
// The bot check (Cloudflare Turnstile) only renders when the app was built with
// NEXT_PUBLIC_TURNSTILE_SITE_KEY. Cloudflare's "flexible" widget is never narrower than 300 px,
// which is wider than this form's column at 320 px, so the widget is the part that used to
// stick out. To check it as it really shows, run against a server started with Cloudflare's
// public test key that always shows the box:
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY=3x00000000000000000000FF
// When the page under test uses that key the box must appear, or the test fails. (A real key
// shows a box only when Cloudflare wants a click, so its absence proves nothing there.)
const VIEWPORT = { width: 320, height: 800 };
const ALWAYS_SHOWN_KEY = '3x00000000000000000000FF';
// Set for the test run too (Playwright's own server inherits it): then a box that never loads,
// for any reason, fails the tests instead of being read as "this build has no box".
const BOX_REQUIRED = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY === ALWAYS_SHOWN_KEY;

/** Resolves to true once the page asks Cloudflare for a box with the always-shown test key. */
function watchForTestKey(page: Page) {
  const seen = { testKey: false };
  page.on('request', (request) => {
    if (request.url().startsWith('https://challenges.cloudflare.com/') && request.url().includes(ALWAYS_SHOWN_KEY)) seen.testKey = true;
  });
  return seen;
}

for (const locale of ['en', 'th']) {
  test(`contact form fits a 320px window (${locale})`, async ({ browser }, testInfo) => {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
    const seen = watchForTestKey(page);
    await page.goto(`/${locale}/contact`);
    const form = page.locator('form').filter({ has: page.locator('#message') });
    await expect(form).toBeVisible();

    // Wait for the bot check when this build has one.
    const widget = form.getByTestId('turnstile');
    const hasWidget = (await widget.count()) > 0;
    let widgetShown = false;
    if (hasWidget) {
      // Cloudflare draws the box inside a closed shadow root, so it is measured from outside.
      widgetShown = await expect
        .poll(() => widget.evaluate((el) => el.getBoundingClientRect().height), { timeout: 20_000 })
        .toBeGreaterThan(0)
        .then(() => true)
        .catch(() => false);
      await page.waitForTimeout(1000); // let the box reach its final size
    }
    if (BOX_REQUIRED || seen.testKey) expect(widgetShown, 'the bot check box is drawn').toBe(true);

    // Show every field error without sending: leave each empty field.
    for (const id of ['name', 'email', 'subject', 'message']) await page.focus(`#${id}`);
    await page.locator('#message').blur();
    await expect(form.locator('p[role="alert"]')).toHaveCount(4);

    const m = await page.evaluate(() => {
      const d = document.documentElement;
      const formEl = document.querySelector('#message')!.closest('form')!;
      const rect = (el: Element) => {
        const b = el.getBoundingClientRect();
        return { left: Math.round(b.left), right: Math.round(b.right), width: Math.round(b.width), height: Math.round(b.height) };
      };
      const parts = [...formEl.querySelectorAll('label, input, textarea, button, p[role="alert"], [data-testid="turnstile"]')];
      const formBox = formEl.getBoundingClientRect();
      return {
        window: `${window.innerWidth} x ${window.innerHeight}`,
        usableWidth: d.clientWidth,
        scrollWidth: d.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        scrollHeight: d.scrollHeight,
        form: rect(formEl),
        widget: (() => {
          const box = formEl.querySelector('[data-testid="turnstile"]');
          return box ? { ...rect(box), contentWidth: box.scrollWidth } : null;
        })(),
        outside: parts
          .filter((el) => {
            const b = el.getBoundingClientRect();
            if (b.width === 0 && b.height === 0) return false;
            return b.left < formBox.left - 0.5 || b.right > formBox.right + 0.5 || b.left < 0 || b.right > d.clientWidth + 0.5;
          })
          .map((el) => ({ tag: el.tagName.toLowerCase(), id: el.id, ...rect(el) })),
      };
    });
    const record = { locale, widgetInBuild: hasWidget, alwaysShownTestKey: seen.testKey, widgetShown, ...m };
    console.log(`[contact-320] ${JSON.stringify(record)}`);
    await testInfo.attach(`contact-320-${locale}.json`, { body: JSON.stringify(record, null, 2), contentType: 'application/json' });

    expect(m.usableWidth, 'usable width').toBeLessThanOrEqual(VIEWPORT.width);
    expect(m.scrollWidth, 'page scrollWidth (no sideways scroll)').toBeLessThanOrEqual(m.usableWidth);
    expect(m.bodyScrollWidth, 'body scrollWidth').toBeLessThanOrEqual(m.usableWidth);
    expect(m.scrollHeight, 'page scrolls vertically').toBeGreaterThan(VIEWPORT.height);
    if (m.widget) expect(m.widget.contentWidth, 'bot check is not wider than its place in the form').toBeLessThanOrEqual(m.widget.width);
    expect(m.outside, 'form parts that stick out of the form or the window').toEqual([]);
    await context.close();
  });
}

// A phone opened sideways has a form column wider than 300 px and gets the wide box. Turned
// upright, the column drops under 300 px and the box must be drawn again in its narrow form.
test('bot check follows the form when a phone is turned upright', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 800, height: 320 } });
  const page = await context.newPage();
  const seen = watchForTestKey(page);
  await page.goto('/en/contact');
  await expect(page.locator('#message')).toBeVisible();
  const widget = page.getByTestId('turnstile');
  const size = () =>
    widget.evaluate((el) => ({ column: el.clientWidth, content: el.scrollWidth, height: el.getBoundingClientRect().height }));
  // Only a page built with the always-shown test key is sure to draw a box to measure.
  const usesTestKey =
    BOX_REQUIRED ||
    ((await widget.count()) > 0 &&
      (await expect.poll(() => seen.testKey, { timeout: 15_000 }).toBe(true).then(() => true).catch(() => false)));
  test.skip(!usesTestKey, 'needs a build with the always-shown Turnstile test key');
  await expect.poll(async () => (await size()).height, { timeout: 20_000 }).toBeGreaterThan(0);
  expect((await size()).column, 'sideways: the column fits the wide box').toBeGreaterThanOrEqual(300);

  await page.setViewportSize(VIEWPORT);
  await expect.poll(async () => (await size()).content - (await size()).column, { timeout: 20_000 }).toBeLessThanOrEqual(0);
  await expect.poll(async () => (await size()).height, { timeout: 20_000 }).toBeGreaterThan(0);
  const page320 = await page.evaluate(() => ({ usable: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(page320.scroll, 'page scrollWidth after turning').toBeLessThanOrEqual(page320.usable);
  await context.close();
});
