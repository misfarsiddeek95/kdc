import { expect, test } from '@playwright/test';
import data from '../../src/dc/gen/routes.json' with { type: 'json' };

const routes = (data as { routes: { path: string }[] }).routes.map((r) => r.path);

test('every page renders without errors, broken images or design-tool links', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
  for (const path of routes) {
    const res = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(res?.status(), path).toBe(200);
    await expect(page.locator('h1').first(), path).toBeVisible();
    const bad = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') ?? '').filter((h) => h.includes('.dc.html')));
    expect(bad, path).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('security headers and SEO files', async ({ request }) => {
  const res = await request.get('/');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-powered-by']).toBeUndefined();
  expect(await (await request.get('/sitemap.xml')).text()).toContain('/padi-courses/open-water-diver/');
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /api/');
  expect((await request.get('/llms.txt')).status()).toBe(200);
  expect((await request.get('/og/?p=/tours/kayaking/')).headers()['content-type']).toBe('image/png');
  expect((await request.get('/no-such-page/')).status()).toBe(404);
});

test('contact form hands the enquiry to WhatsApp when no backend is set', async ({ page }) => {
  await page.goto('/contact/');
  await page.fill('#c-name', 'Test Person');
  await page.fill('#c-email', 'test@example.com');
  await page.fill('#c-msg', 'Two divers in March');
  await page.waitForTimeout(3200);
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('.form-status')).toContainText('WhatsApp');
});

test('booking: activity, date, details, review, send', async ({ page, isMobile }) => {
  test.skip(isMobile, 'covered on desktop');
  await page.goto('/book/');
  await page.getByRole('button', { name: /Fun dives/ }).click();
  await page.getByRole('button', { name: /^Continue$/ }).click();
  for (let i = 0; i < 6; i++) {
    const days = page.locator('button[aria-pressed="false"]:not([disabled])').filter({ hasText: /^\d+/ });
    if (await days.count()) {
      await days.first().click();
      break;
    }
    await page.getByRole('button', { name: /next month/i }).click();
  }
  await page.getByRole('button', { name: /^Continue$/ }).click();
  await page.fill('#k-first', 'Test');
  await page.fill('#k-last', 'Diver');
  await page.fill('#k-email', 'test@example.com');
  await page.fill('#k-phone', '+44 7700 900123');
  const terms = page.getByRole('checkbox').first();
  if (!(await terms.isChecked())) await terms.check();
  await page.getByRole('button', { name: /^Continue$/ }).click();
  await page.waitForTimeout(3200);
  await page.getByRole('button', { name: /Send reservation request/ }).click();
  await expect(page.getByText('Request reference')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', /wa\.me\/94776636590\?text=/);
});

test('mobile menu opens and closes on navigation', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('link', { name: 'Dive sites' }).last().click();
  await page.waitForURL('**/dive-sites/');
  await expect(page.locator('.mobile-nav')).toBeHidden();
});
