import { test, expect } from '@playwright/test';

test('3D campus: views, building selection, interiors, tour and walk', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/campus-tour?quality=low');
  const viewer = page.getByTestId('campus-viewer');
  await expect(viewer).toHaveAttribute('data-status', 'ready', { timeout: 240_000 });

  // click the Main Building in the canvas
  await page.waitForTimeout(1500);
  const pt = await page.evaluate(() => (window as any).__campus.project('main_building'));
  expect(await page.evaluate(([x, y]) => (window as any).__campus.pickAt(x, y), [pt.x, pt.y])).toBe('main_building');
  await page.mouse.click(pt.x, pt.y);
  const card = page.getByTestId('building-card');
  await expect(card.getByRole('heading')).toHaveText('Main Building');
  await expect(card.getByText('(model; to be verified)')).toBeVisible();

  // enter an illustrative interior and come back
  await card.getByRole('button', { name: 'Library reading hall' }).count();
  await card.getByRole('button', { name: 'Classroom' }).click();
  await expect(page.getByText('ILLUSTRATIVE – NOT THE ACTUAL ROOM')).toBeVisible();
  await expect(viewer).toHaveAttribute('data-mode', 'walk', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Exit to campus' }).click();
  await expect(page.getByRole('button', { name: 'Top' })).toBeVisible();

  // all six required views + ground walk
  for (const v of ['Front', 'Rear', 'Left side', 'Right side', 'Top', 'Aerial']) {
    await page.getByRole('button', { name: v, exact: true }).click();
    await expect(viewer).toHaveAttribute('data-mode', 'orbit', { timeout: 10_000 });
  }
  await page.getByRole('button', { name: 'Daylight' }).click();
  await expect(page.getByRole('button', { name: 'Evening' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: /Guided tour/ }).click();
  await expect(page.getByText(/Guided tour · 1\/13/)).toBeVisible();
  await page.getByRole('button', { name: 'Stop tour' }).click();

  await page.getByRole('button', { name: 'Walk (ground)' }).click();
  await expect(viewer).toHaveAttribute('data-mode', 'walk');

  // keyboard-accessible building list
  await page.getByRole('navigation', { name: 'Buildings' }).getByRole('button', { name: 'Central Library' }).click();
  await expect(card.getByRole('heading')).toHaveText('Central Library');
  expect(errors).toEqual([]);
});

test('3D campus falls back to the video when WebGL is unavailable', async ({ browser }) => {
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => { const orig = HTMLCanvasElement.prototype.getContext; (HTMLCanvasElement.prototype as any).getContext = function (t: string, ...a: unknown[]) { return /webgl/.test(t) ? null : (orig as any).call(this, t, ...a); }; });
  const page = await ctx.newPage();
  await page.goto('/campus-tour');
  await expect(page.getByText('The interactive 3D campus could not start on this device.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Watch the video tour' })).toBeVisible();
  await ctx.close();
});
