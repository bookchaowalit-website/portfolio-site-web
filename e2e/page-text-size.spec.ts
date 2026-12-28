import { test, expect, type Page } from '@playwright/test';

const pages = ['/atlas', '/now'];

/** Every text in the page's main part that is drawn smaller than 12 px. */
const smallTexts = (page: Page) =>
  page.evaluate(() => {
    const small: string[] = [];
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent!.trim();
      const parent = walker.currentNode.parentElement!;
      if (!text || !parent.getClientRects().length || ['SCRIPT', 'STYLE'].includes(parent.tagName)) continue;
      let size = parseFloat(getComputedStyle(parent).fontSize);
      // Text inside a drawing grows and shrinks with the drawing.
      if (parent instanceof SVGGraphicsElement) size *= parent.getScreenCTM()!.a;
      if (size < 11.95) small.push(`${size.toFixed(1)}px ${text}`);
    }
    return small;
  });

/** How many names the Atlas graph shows, and which are cut off or cover another one. */
const graphNames = (page: Page) =>
  page.evaluate(() => {
    const texts = [...document.querySelectorAll('main svg text')].map((t) => ({
      name: t.textContent!,
      box: t.getBoundingClientRect(),
      svg: t.closest('svg')!.getBoundingClientRect(),
    }));
    const problems: string[] = [];
    texts.forEach(({ name, box, svg }, i) => {
      if (box.left < svg.left - 1 || box.right > svg.right + 1) problems.push(`${name} is cut off`);
      for (const other of texts.slice(i + 1)) {
        const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
        const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
        // The boxes hold the empty space above and below the letters, so they may touch a little.
        if (x > 1 && y > 4) problems.push(`${name} covers ${other.name}`);
      }
    });
    return { names: texts.length, problems };
  });

for (const width of [320, 360, 414, 768, 1280]) {
  for (const locale of ['th', 'en']) {
    for (const path of pages) {
      test(`/${locale}${path} has no text under 12px in a ${width}px window`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height: 800 } });
        const page = await context.newPage();
        await page.goto(`/${locale}${path}`);
        await expect.poll(() => smallTexts(page)).toEqual([]);
        await context.close();
      });
    }
  }

  test(`the names in the Atlas graph do not cover each other in a ${width}px window`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto('/th/atlas');
    await expect.poll(() => smallTexts(page)).toEqual([]);
    await page.evaluate(() => document.fonts.ready);
    const { names, problems } = await graphNames(page);
    expect(problems).toEqual([]);
    expect(names).toBeGreaterThan(8);
    await context.close();
  });
}

test('the Atlas details and grid have no text under 12px, and a tapped circle shows its name', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const page = await context.newPage();
  await page.goto('/en/atlas');
  await expect.poll(() => smallTexts(page)).toEqual([]);
  const graph = page.locator('main svg').filter({ has: page.locator('text') });
  await expect(graph.getByText('Communication', { exact: true })).toHaveCount(0);
  // "Communication" has no free place on a phone: its circle is the biggest one of its group.
  const circles = graph.locator('g.cursor-pointer');
  for (let i = 0; i < (await circles.count()); i++) {
    await circles.nth(i).dispatchEvent('click');
    if (await graph.getByText('Communication', { exact: true }).count()) break;
  }
  await expect(graph.getByText('Communication', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Communication' }).first()).toBeVisible();
  expect(await smallTexts(page)).toEqual([]);
  await page.reload();
  await page.getByRole('button', { name: 'Grid', exact: false }).first().click();
  await expect(graph).toHaveCount(0);
  await expect.poll(() => smallTexts(page)).toEqual([]);
  await context.close();
});

for (const width of [320, 360, 452, 768, 1280]) {
  test(`the name of a selected circle covers no other name in a ${width}px window`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto('/en/atlas');
    await expect.poll(() => smallTexts(page)).toEqual([]);
    const circles = page.locator('main svg g.cursor-pointer');
    const count = await circles.count();
    expect(count).toBeGreaterThan(20);
    for (let i = 0; i < count; i++) {
      await circles.nth(i).dispatchEvent('click');
      const name = (await circles.nth(i).getAttribute('data-name'))!;
      await expect(page.locator('main svg').getByText(name, { exact: true })).toBeVisible();
      expect((await graphNames(page)).problems).toEqual([]);
    }
    await context.close();
  });
}

test('the Atlas names keep their size when the window changes while the grid is open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en/atlas');
  await expect.poll(() => smallTexts(page)).toEqual([]);
  await page.getByRole('button', { name: 'Grid' }).first().click();
  await expect(page.locator('main svg text')).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: 'Graph' }).first().click();
  await expect(page.locator('main svg text').first()).toBeVisible();
  await expect.poll(() => smallTexts(page)).toEqual([]);
});

for (const width of [768, 1280]) {
  test(`the names in the Atlas graph never move while the page opens in a ${width}px window`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const seen: Record<string, string[]> = ((window as unknown as { namePlaces: object }).namePlaces = {});
      const look = () => {
        for (const text of document.querySelectorAll('main svg text')) {
          if (getComputedStyle(text).visibility === 'hidden') continue;
          const at = `${text.getAttribute('x')} ${text.getAttribute('y')} ${text.getAttribute('font-size')}`;
          const places = (seen[text.textContent!] ??= []);
          if (!places.includes(at)) places.push(at);
        }
        requestAnimationFrame(look);
      };
      look();
    });
    await page.goto('/en/atlas');
    await expect(page.locator('main svg text').first()).toBeVisible();
    await page.waitForTimeout(500);
    const places = await page.evaluate(() => (window as unknown as { namePlaces: Record<string, string[]> }).namePlaces);
    expect(Object.keys(places).length).toBeGreaterThan(8);
    expect(Object.entries(places).filter(([, at]) => at.length > 1)).toEqual([]);
    await context.close();
  });
}

for (const theme of ['light', 'dark']) {
  test(`the Atlas group names stand out from the page in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto('/en/atlas');
    await expect.poll(() => smallTexts(page)).toEqual([]);
    const contrasts = () =>
      page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const pen = canvas.getContext('2d', { willReadFrequently: true })!;
        const back = getComputedStyle(document.body).backgroundColor;
        // How bright a colour is on the page, 0 to 1, as WCAG counts it.
        const light = (color: string, alpha: number) => {
          pen.globalAlpha = 1;
          pen.fillStyle = back;
          pen.fillRect(0, 0, 1, 1);
          pen.globalAlpha = alpha;
          pen.fillStyle = color;
          pen.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) =>
            v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const page = light(back, 1);
        const titles = [...document.querySelectorAll('main svg text.font-semibold')];
        const names = titles.map((t) => t.textContent);
        const buttons = [...document.querySelectorAll('main button')].filter((b) => names.includes(b.textContent));
        return [...titles, ...buttons].map((el) => {
          const style = getComputedStyle(el);
          const own = light(el instanceof SVGElement ? style.fill : style.color, Number(style.opacity));
          return { name: el.textContent, ratio: (Math.max(own, page) + 0.05) / (Math.min(own, page) + 0.05) };
        });
      });
    // Where a title crosses a circle, an edge in the page colour keeps them apart.
    const edges = await page.locator('main svg text.font-semibold').evaluateAll((titles) =>
      titles.map((title) => {
        const { paintOrder, stroke, strokeWidth, fontSize } = getComputedStyle(title);
        return paintOrder.startsWith('stroke') && stroke !== 'none' && parseFloat(strokeWidth) >= parseFloat(fontSize) / 4;
      })
    );
    expect(edges).toEqual(Array(8).fill(true));
    const all = await contrasts();
    expect(all).toHaveLength(16);
    expect(all.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
    // With one group chosen the other titles step back, but stay readable.
    await page.getByRole('button', { name: 'Life & Health', exact: true }).click();
    const titles = () => contrasts().then((list) => list.slice(0, 8).filter(({ ratio }) => ratio < 4.5));
    await expect.poll(titles).toEqual([]);
  });
}
