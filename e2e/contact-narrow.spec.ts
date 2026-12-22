import { test, expect } from '@playwright/test';

// Task t445 (Accessibility Desk): the contact form at a 320 x 800 window, in both languages.
// Nothing here presses the send button, so no message is ever sent.
//
// The bot check (Cloudflare Turnstile) only renders when the app was built with
// NEXT_PUBLIC_TURNSTILE_SITE_KEY. Cloudflare's "flexible" widget is never narrower than 300 px,
// which is wider than this form's column at 320 px, so the widget is the part that used to
// stick out. To check it as it really shows, run against a server started with Cloudflare's
// public test key that always shows the box:
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY=3x00000000000000000000FF
const VIEWPORT = { width: 320, height: 800 };

for (const locale of ['en', 'th']) {
  test(`contact form fits a 320px window (${locale})`, async ({ browser }, testInfo) => {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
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
    const record = { locale, widgetInBuild: hasWidget, widgetShown, ...m };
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
