import { test, expect, type Browser, type Page, type TestInfo } from '@playwright/test';

// Task t445 (Accessibility Desk): the contact form at a 320 x 800 window, in both languages.
// Nothing here presses the send button, so no message is ever sent.
//
// The bot check (Cloudflare Turnstile) only renders when the app was built with
// NEXT_PUBLIC_TURNSTILE_SITE_KEY. Cloudflare's "flexible" widget is never narrower than 300 px,
// which is wider than this form's column at 320 px, so the widget is the part that used to
// stick out. To check it as it really shows, run `npm run e2e:contact-narrow`: it starts the
// app with Cloudflare's public test key that always shows the box
// (NEXT_PUBLIC_TURNSTILE_SITE_KEY=3x00000000000000000000FF) and the box must then appear, or
// the tests fail. On any other build the bot check tests are skipped: a real key shows a box
// only when Cloudflare wants a click, so its absence proves nothing there.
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

/** True when the page under test must draw a box: the always-shown test key is in use. */
async function usesTestKey(page: Page, seen: { testKey: boolean }) {
  if (BOX_REQUIRED) return true;
  if ((await page.getByTestId('turnstile').count()) === 0) return false;
  return expect.poll(() => seen.testKey, { timeout: 15_000 }).toBe(true).then(() => true).catch(() => false);
}

/**
 * Opens the contact form at 320 x 800, shows every field error and measures it. With
 * `withBox` the bot check must be drawn, and it is measured in the same pass as everything
 * else: a box that is missing, or has no height at that moment, fails the test.
 */
async function checkForm(browser: Browser, testInfo: TestInfo, locale: string, withBox: boolean) {
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  const seen = watchForTestKey(page);
  await page.goto(`/${locale}/contact`);
  const form = page.locator('form').filter({ has: page.locator('#message') });
  await expect(form).toBeVisible();

  if (withBox) {
    test.skip(!(await usesTestKey(page, seen)), 'needs a build with the always-shown Turnstile test key');
    // Cloudflare draws the box inside a closed shadow root, so it is measured from outside.
    await expect
      .poll(() => form.getByTestId('turnstile').evaluate((el) => el.getBoundingClientRect().height), {
        timeout: 20_000,
        message: 'the bot check box is drawn',
      })
      .toBeGreaterThan(0);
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
  const record = { locale, botCheckRequired: withBox, alwaysShownTestKey: BOX_REQUIRED || seen.testKey, ...m };
  console.log(`[contact-320] ${JSON.stringify(record)}`);
  await testInfo.attach(`contact-320-${locale}${withBox ? '-bot-check' : ''}.json`, {
    body: JSON.stringify(record, null, 2),
    contentType: 'application/json',
  });

  if (withBox) {
    // Measured together with the numbers below, after the field errors appeared.
    expect(m.widget, 'the bot check is in the form').not.toBeNull();
    expect(m.widget!.height, 'the bot check box is drawn when the form is measured').toBeGreaterThan(0);
    expect(m.widget!.width, 'the bot check has a width when the form is measured').toBeGreaterThan(0);
  }
  expect(m.usableWidth, 'usable width').toBeLessThanOrEqual(VIEWPORT.width);
  expect(m.scrollWidth, 'page scrollWidth (no sideways scroll)').toBeLessThanOrEqual(m.usableWidth);
  expect(m.bodyScrollWidth, 'body scrollWidth').toBeLessThanOrEqual(m.usableWidth);
  expect(m.scrollHeight, 'page scrolls vertically').toBeGreaterThan(VIEWPORT.height);
  if (m.widget) expect(m.widget.contentWidth, 'bot check is not wider than its place in the form').toBeLessThanOrEqual(m.widget.width);
  expect(m.outside, 'form parts that stick out of the form or the window').toEqual([]);
  await context.close();
}

for (const locale of ['en', 'th']) {
  // Labels, fields, errors and the button only: this one says nothing about the bot check,
  // so it also runs on a build that has none (CI builds without a Turnstile key).
  test(`contact form fields fit a 320px window (${locale})`, async ({ browser }, testInfo) => {
    await checkForm(browser, testInfo, locale, false);
  });

  // The task's acceptance check. It is skipped, never passed, on a build without the
  // always-shown test key; `npm run e2e:contact-narrow` sets the key, and then a missing box fails.
  test(`contact form with the bot check shown fits a 320px window (${locale})`, async ({ browser }, testInfo) => {
    await checkForm(browser, testInfo, locale, true);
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
  test.skip(!(await usesTestKey(page, seen)), 'needs a build with the always-shown Turnstile test key');
  await expect.poll(async () => (await size()).height, { timeout: 20_000 }).toBeGreaterThan(0);
  expect((await size()).column, 'sideways: the column fits the wide box').toBeGreaterThanOrEqual(300);

  await page.setViewportSize(VIEWPORT);
  await expect.poll(async () => (await size()).content - (await size()).column, { timeout: 20_000 }).toBeLessThanOrEqual(0);
  await expect.poll(async () => (await size()).height, { timeout: 20_000 }).toBeGreaterThan(0);
  const page320 = await page.evaluate(() => ({ usable: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(page320.scroll, 'page scrollWidth after turning').toBeLessThanOrEqual(page320.usable);
  await context.close();
});
