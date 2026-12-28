import { test, expect } from '@playwright/test';
import { allProjects } from '../src/data/app-projects';
import { getServices } from '../src/data/services';

test.describe('Projects Page', () => {
  test('loads and shows project cards', async ({ page }) => {
    await page.goto('/en/projects');
    // Should have search input
    const search = page.locator('input[aria-label="Search projects"]');
    await expect(search).toBeVisible();
  });

  test('project detail keeps status and evidence localized', async ({ page }) => {
    await page.goto('/th/projects/real-estate-analyzer');
    await expect(page.getByRole('heading', { name: 'Yield Line — Property Decision Desk' })).toBeVisible();
    await expect(page.getByText('เผยแพร่แล้ว', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Evidence:', { exact: false })).not.toBeVisible();
    await expect(page.getByText('หลักฐาน: ต้นแบบ', { exact: true })).toBeVisible();
  });

  test('search input filters projects', async ({ page }) => {
    await page.goto('/en/projects');
    const search = page.locator('input[aria-label="Search projects"]');
    await search.fill('kanban');
    // Results count should update
    const results = page.locator('p[aria-live="polite"]');
    await expect(results).toBeVisible();
    await expect(page).toHaveURL(/\/en\/projects\?q=kanban/);
  });

  test('shows a first batch, adds more on request, and keeps every project linked in the HTML', async ({ page, request }) => {
    const total = allProjects.length;
    const html = await (await request.get('/en/projects')).text();
    for (const { slug } of allProjects) expect(html, slug).toContain(`href="/en/projects/${slug}"`);

    await page.goto('/en/projects');
    await expect(page.locator('[role="group"][aria-label="Browse by domain"]')).toBeVisible();
    const cards = page.locator('main li:visible h3');
    const first = await cards.count();
    expect(first).toBeLessThan(total);
    const more = page.getByRole('link', { name: /^Show \d+ more$/ });
    await expect(more).toHaveAttribute('href', /page=2/);
    await more.click();
    await expect(page).toHaveURL(/\/en\/projects\?page=2/);
    await expect(cards).toHaveCount(first + 18);
    // The focus moves to the first card that was added.
    await expect(cards.nth(first).getByRole('link')).toBeFocused();
    // The longer list also opens by its address.
    await page.reload();
    await expect(cards).toHaveCount(first + 18);
  });

  test('Back from a filter brings the longer list back', async ({ page }) => {
    await page.goto('/en/projects');
    const cards = page.locator('main li:visible h3');
    const first = await cards.count();
    await page.getByRole('link', { name: /^Show \d+ more$/ }).click();
    await expect(cards).toHaveCount(first + 18);
    await page.getByRole('group', { name: 'Filter by what you can open' }).getByRole('link', { name: /^Prototype/ }).click();
    await expect(page).toHaveURL(/show=prototype/);
    await expect(cards).toHaveCount(18);
    await page.goBack();
    await expect(page).toHaveURL(/\/en\/projects\?page=2$/);
    await expect(cards).toHaveCount(first + 18);
  });

  test('puts works with a picture and a demo first, and never boasts a zero', async ({ page }) => {
    await page.goto('/en/projects');
    const featured = page.getByRole('region', { name: 'Start with these' }).locator('li');
    await expect(featured).toHaveCount(9);
    for (const card of await featured.all()) {
      await expect(card.locator('img')).toHaveCount(1);
      await expect(card.getByRole('link', { name: /^Open the demo/ })).toHaveAttribute('href', /^https:/);
    }
    await expect(page.locator('main').getByText(/^0$/)).toHaveCount(0);
    await expect(page.locator('main').getByText('Stars', { exact: true })).toHaveCount(0);
  });

  test('prototypes and offline projects are a filter away and say what they are', async ({ page }) => {
    await page.goto('/en/projects');
    await page.getByRole('group', { name: 'Filter by what you can open' }).getByRole('link', { name: /^Offline or retired/ }).click();
    await expect(page).toHaveURL(/show=offline/);
    const cards = page.locator('main li:visible').filter({ has: page.locator('h3') });
    await expect(cards.first()).toContainText('Offline');
    for (const card of await cards.all()) await expect(card).toContainText(/Offline|Archived/);
    await expect(page.locator('main li:visible').getByRole('link', { name: /^Open the demo/ })).toHaveCount(0);
  });

  test('Thai project cards have no English description', async ({ page }) => {
    await page.goto('/th/projects');
    for (const text of await page.locator('main li:visible h3 + p').allTextContents()) expect(text).toMatch(/[ก-ฮ]/);
  });
});

test.describe('Contact Page', () => {
  for (const locale of ['en', 'th'] as const) {
    test(`promises one reply time and offers only what is sold (${locale})`, async ({ page }) => {
      await page.goto(`/${locale}/contact`);
      const main = page.locator('main');
      await expect(main).toContainText(/24-48 (hours|ชั่วโมง)/);
      await expect(main).not.toContainText(/same day|2-4 hours|ASAP|urgent|ภายในวันเดียวกัน|2-4 ชั่วโมง|เร็วที่สุด/i);
      const help = main.getByRole('region', { name: locale === 'en' ? 'What I can help with' : 'งานที่รับทำ' });
      await expect(help.getByRole('listitem')).toHaveText(getServices(locale).services.map((service) => service.name));
    });
  }

  test('contact form has proper labels', async ({ page }) => {
    await page.goto('/en/contact');
    await expect(page.locator('label[for="name"]')).toBeVisible();
    await expect(page.locator('label[for="email"]')).toBeVisible();
    await expect(page.locator('label[for="subject"]')).toBeVisible();
    await expect(page.locator('label[for="message"]')).toBeVisible();
  });

  test('contact form fields have aria-describedby', async ({ page }) => {
    await page.goto('/en/contact');
    const nameInput = page.locator('#name');
    await nameInput.fill('A');
    await page.locator('#email').fill('hello@example.com');
    await page.locator('#subject').fill('Hi');
    await page.locator('#message').fill('Short');
    await page.getByRole('button', { name: /send/i }).click();
    await expect(nameInput).toHaveAttribute('aria-describedby', 'name-error');
  });
});

test.describe('Blog Page', () => {
  test('blog page loads', async ({ page }) => {
    await page.goto('/en/blog');
    // Should have blog content
    await expect(page.locator('main')).toBeVisible();
  });
});
