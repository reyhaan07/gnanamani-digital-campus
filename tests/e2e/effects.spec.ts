import { test, expect } from '@playwright/test';

test('glass-shatter intro plays once and never blocks the page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#intro')).toBeAttached();
  await page.getByRole('link', { name: 'Explore the 3D campus' }).hover({ timeout: 2000 }); // reachable while the intro is on screen
  await expect(page.locator('#intro')).toHaveCount(0, { timeout: 8000 });
  await page.reload();
  await expect(page.locator('#intro')).toHaveCount(0, { timeout: 2000 });  // skipped for the rest of the session
});

test('book flips through departments and flashlight mode toggles', async ({ page }) => {
  await page.goto('/?nointro');
  const book = page.getByRole('group', { name: /Departments book/ });
  await book.scrollIntoViewIfNeeded();
  await expect(page.getByText('Cover', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.getByText(/Pages 2–3 of/)).toBeVisible();
  await expect(page.locator('.book-leaf.is-flipped')).toHaveCount(1);
  await book.focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('.book-leaf.is-flipped')).toHaveCount(2);

  await page.getByRole('button', { name: /Flashlight/ }).first().click();
  await expect(page.locator('html')).toHaveClass(/flashlight/);
  await expect(page.getByRole('button', { name: /Exit flashlight/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).not.toHaveClass(/flashlight/);
});

test('reduced motion shows all content without animations', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('#intro')).toBeHidden();
  const op = await page.locator('[data-reveal]').first().evaluate(e => getComputedStyle(e).opacity);
  expect(op).toBe('1');
  await ctx.close();
});

test('colour themes switch, recolour the site and persist', async ({ page }) => {
  await page.goto('/?nointro');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'midnight');
  const accent = () => page.evaluate(() => getComputedStyle(document.querySelector('a[href="/admissions#enquire"]')!).backgroundColor);
  const before = await accent();
  await page.getByRole('button', { name: /Theme/ }).first().click();
  await page.getByRole('radio', { name: /Mint Violet/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'mint');
  expect(await accent()).not.toBe(before);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'mint');
  for (const t of ['Graphite Red', 'Classic', 'Midnight Magenta']) {
    await page.getByRole('button', { name: /Theme/ }).first().click();
    await page.getByRole('radio', { name: new RegExp(t) }).click();
  }
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'midnight');
});
