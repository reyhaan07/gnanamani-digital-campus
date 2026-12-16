import { test, expect } from '@playwright/test';

test('home shows verified figures with sources and pending placeholders @mobile', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Gnanamani College of Technology/);
  await expect(page.getByText('4,004').first()).toBeVisible();
  await expect(page.getByText(/Source: NIRF 2025/).first()).toBeVisible();
  await expect(page.getByText('Awaiting approved text from the college').first()).toBeVisible();   // vision/mission are not invented
});

test('department page lists programmes and labs, never invents fees', async ({ page }) => {
  await page.goto('/departments/cse');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Computer Science and Engineering');
  await expect(page.getByText('NBA accredited')).toBeVisible();
  await expect(page.getByText('Cloud Computing')).toBeVisible();
  await expect(page.getByText('Approved fee pending')).toBeVisible();
});

test('placements separate unique students from offers', async ({ page }) => {
  await page.goto('/placements');
  await expect(page.getByRole('columnheader', { name: 'Unique students placed' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Total offers' })).toBeVisible();
  await expect(page.getByRole('cell', { name: /384/ })).toBeVisible();
});

test('enquiry form validates and never fakes success without a database @mobile', async ({ page }) => {
  await page.goto('/admissions');
  await page.getByRole('button', { name: 'Submit enquiry' }).click();
  await expect(page.getByText('Enter a valid 10-digit Indian mobile number')).toBeVisible();
  await page.getByLabel('Student name *').fill('Test Student');
  await page.getByLabel('Mobile number *').fill('9876543210');
  await page.getByLabel('Preferred course *').selectOption({ label: 'B.E. Computer Science and Engineering' });
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Submit enquiry' }).click();
  const msg = page.locator('form [role=alert]');
  await expect(msg).toBeVisible();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) await expect(msg).toHaveText(/not connected yet/);
});

test('admin routes are protected', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByText(/needs a Supabase project|Management portal/)).toBeVisible();
});
