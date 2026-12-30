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
  await expect(page.getByRole('button', { name: 'Top', exact: true })).toBeVisible();

  // camera views (toolbar), Google-Maps-style controls and street level
  const toolbar = page.getByRole('toolbar', { name: 'Camera views' });
  for (const v of ['Main Block', 'From NH 44', 'East side', 'South side', 'Top', 'Aerial']) {
    await toolbar.getByRole('button', { name: v, exact: true }).click();
    await expect(viewer).toHaveAttribute('data-mode', 'orbit', { timeout: 10_000 });
  }
  await page.getByRole('button', { name: /^Compass/ }).click();
  await expect.poll(() => page.evaluate(() => { const h = (window as any).__campus.heading(); return Math.min(h, 360 - h); }), { timeout: 10_000 }).toBeLessThan(1.5);   // north up
  await page.getByRole('button', { name: 'Zoom in' }).click();

  // real sun: live by default; the panel moves it to a chosen time and back
  expect(await page.evaluate(() => (window as any).__campus.getSun().live)).toBe(true);
  await toolbar.getByRole('button', { name: /IST/ }).click();
  const panel = page.getByRole('group', { name: 'Sun and time of day' });
  await panel.getByRole('button', { name: 'Sunset' }).click();
  expect(await page.evaluate(() => (window as any).__campus.getSun().live)).toBe(false);
  await panel.getByRole('button', { name: 'Now (live)' }).click();
  expect(await page.evaluate(() => (window as any).__campus.getSun().live)).toBe(true);
  await panel.getByRole('button', { name: 'Close sun settings' }).click();

  await page.getByRole('button', { name: /Guided tour/ }).click();
  await expect(page.getByText(/Guided tour · 1\/9/)).toBeVisible();
  await page.getByRole('button', { name: 'Stop tour' }).click();

  await toolbar.getByRole('button', { name: 'Street level' }).click();
  await expect(viewer).toHaveAttribute('data-mode', 'walk');
  await page.getByRole('button', { name: 'Exit street level' }).click();
  await expect(viewer).toHaveAttribute('data-mode', 'orbit', { timeout: 10_000 });

  // keyboard-accessible building list
  await page.getByRole('navigation', { name: 'Buildings' }).getByRole('button', { name: 'Gnanamani College of Engineering' }).click();
  await expect(card.getByRole('heading')).toHaveText('Gnanamani College of Engineering');
  await expect(page.getByRole('link', { name: '© OpenStreetMap contributors' })).toBeVisible();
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

test('3D campus does no rendering work while the view is still', async ({ page }) => {
  await page.goto('/campus-tour?quality=low');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 240_000 });
  await page.evaluate(() => (window as any).__campus.setSunTime('2026-12-17T06:30:00Z'));   // fixed sun: no live updates during the check
  await page.waitForTimeout(2000);
  const a = await page.evaluate(() => (window as any).__campus.stats());
  await page.waitForTimeout(3000);
  const b = await page.evaluate(() => (window as any).__campus.stats());
  expect(b.frames - a.frames).toBe(0);           // render-on-demand: idle costs nothing
  expect(a.calls).toBeLessThan(400);              // static meshes merged
  expect(a.triangles).toBeLessThan(700_000);
});

test('3D campus sits in its real surroundings with the real sun', async ({ page }) => {
  await page.goto('/campus-tour?quality=low');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 240_000 });
  // map labels from OpenStreetMap and the highway next to the campus
  await expect(page.getByText('NH 44', { exact: true }).first()).toBeAttached();
  await expect(page.getByText('Pachal', { exact: true })).toBeAttached();
  // December solstice, local solar noon (12:15:36 IST): the sun stands due south, ~55° high
  const sun = await page.evaluate(() => { const c = (window as any).__campus; c.setSunTime('2026-12-21T06:45:36Z'); return c.getSun(); });
  expect(sun.live).toBe(false);
  expect(Math.abs(sun.azimuth - 180)).toBeLessThan(1);
  expect(sun.elevation).toBeGreaterThan(54.5); expect(sun.elevation).toBeLessThan(55.8);
  // night: the sun is below the horizon
  expect(await page.evaluate(() => { const c = (window as any).__campus; c.setSunTime('2026-12-21T16:30:00Z'); return c.getSun().elevation; })).toBeLessThan(-30);
});

test('Google satellite ground: session, tiles and attribution (Map Tiles API mocked)', async ({ page }) => {
  // The real API needs a key with billing; here every Google request is answered locally to check our side of the integration.
  const calls: string[] = [];
  await page.addInitScript(() => { (window as any).__GMAPS_TILES_KEY__ = 'TEST-KEY'; });
  await page.route('https://tile.googleapis.com/**', async route => {
    const u = new URL(route.request().url()); calls.push(u.pathname);
    if (u.pathname === '/v1/createSession') return route.fulfill({ json: { session: 'sess-1', expiry: '9999999999', tileWidth: 256, tileHeight: 256, imageFormat: 'jpeg' }, headers: { 'access-control-allow-origin': '*' } });
    if (u.pathname.startsWith('/v1/2dtiles/')) return route.fulfill({ path: 'public/media/photos/trail-front-lawn.jpg', headers: { 'access-control-allow-origin': '*', 'content-type': 'image/jpeg' } });
    if (u.pathname === '/tile/v1/viewport') return route.fulfill({ json: { copyright: 'Imagery ©2026 Test Provider' }, headers: { 'access-control-allow-origin': '*' } });
    return route.abort();
  });
  await page.goto('/campus-tour?quality=low');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 240_000 });
  await expect(page.getByText('Imagery ©2026 Test Provider')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('img', { name: 'Google' })).toBeAttached();
  expect(calls[0]).toBe('/v1/createSession');
  await expect.poll(() => page.evaluate(() => (window as any).__campus.stats().imagery?.loaded ?? 0), { timeout: 60_000 }).toBeGreaterThan(20);
  const st = await page.evaluate(() => (window as any).__campus.stats());
  expect(st.imagery.failed).toBe(0); expect(st.imagery.provider).toBe('google');
  expect(st.osmVisible).toBe(false);               // OSM roads/buildings give way to the imagery
  expect(calls.filter(c => c.startsWith('/v1/2dtiles/')).length).toBe(st.imagery.total);
});

test('Esri World Imagery ground: free ArcGIS key, tiles and attribution (service mocked)', async ({ page }) => {
  const calls: string[] = [];
  await page.addInitScript(() => { (window as any).__ARCGIS_KEY__ = 'TEST-ESRI-KEY'; });
  await page.route('https://ibasemaps-api.arcgis.com/**', async route => {
    const u = new URL(route.request().url()); calls.push(u.pathname + '?' + u.searchParams.get('token'));
    const cors = { 'access-control-allow-origin': '*' };
    if (u.pathname.endsWith('/World_Imagery/MapServer')) return route.fulfill({ json: { copyrightText: 'Source: Esri, Test Imagery Provider' }, headers: cors });
    if (u.pathname.includes('/World_Imagery/MapServer/tile/')) return route.fulfill({ path: 'public/media/photos/trail-front-lawn.jpg', headers: { ...cors, 'content-type': 'image/jpeg' } });
    return route.abort();
  });
  await page.goto('/campus-tour?quality=low');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 240_000 });
  await expect(page.getByText('Powered by Esri · Source: Esri, Test Imagery Provider')).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).__campus.stats().imagery?.loaded ?? 0), { timeout: 60_000 }).toBeGreaterThan(20);
  const st = await page.evaluate(() => (window as any).__campus.stats());
  expect(st.imagery.provider).toBe('esri'); expect(st.imagery.failed).toBe(0); expect(st.osmVisible).toBe(false);
  expect(calls.every(c => c.endsWith('?TEST-ESRI-KEY'))).toBe(true);                     // every request carries the key
  expect(calls.filter(c => c.includes('/tile/')).length).toBe(st.imagery.total);
});

test('directions: route on campus roads, game HUD, auto-walk to the destination', async ({ page }) => {
  await page.goto('/campus-tour?quality=low');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 240_000 });
  await page.getByRole('button', { name: '➤ Directions' }).click();
  await page.locator('#nav-from').selectOption('gate');
  await page.locator('#nav-to').selectOption('mt_hostel');
  await page.getByRole('button', { name: 'Walk me there ▶' }).click();
  const hud = page.getByTestId('nav-hud');
  await expect(hud).toContainText('To Mother Teresa Hostel');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-mode', 'walk');
  await expect(hud).toContainText('You have arrived!', { timeout: 180_000 });
  await hud.getByRole('button', { name: 'Done' }).click();
  await expect(hud).toHaveCount(0);
});

test('realism (high quality): soft shadows, sky environment, water, particles, grade, still view stays idle, photo mode', async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto('/campus-tour?quality=high');
  await expect(page.getByTestId('campus-viewer')).toHaveAttribute('data-status', 'ready', { timeout: 400_000 });
  await page.evaluate(() => (window as any).__campus.setSunTime('2026-12-30T15:00:00+05:30'));
  const r = await page.evaluate(() => (window as any).__campus.realism());
  expect(r).toMatchObject({ quality: 'high', softShadows: true, skyEnvironment: true, water: 2, particles: true, grade: true, photo: null });
  const life = await page.evaluate(() => (window as any).__campus.life());
  expect(life.buses).toBe(12); expect(life.students).toBeGreaterThan(100); expect(life.streetlights).toBeGreaterThan(20); expect(life.twoWheelers).toBeGreaterThan(5);
  await page.evaluate(() => (window as any).__campus.setPeople(false));   // walking students animate; idle check without them
  await page.waitForTimeout(3000);
  const f0 = await page.evaluate(() => (window as any).__campus.stats().frames);
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => (window as any).__campus.stats().frames)).toBe(f0);   // still view: no frames
  await page.evaluate(() => (window as any).__campus.setCamera(-60, 30, -70, 10, 0, -10));
  await page.waitForTimeout(2000);
  await page.getByTestId('photo-mode').click();
  await expect(page.getByTestId('photo-hud')).toContainText('samples', { timeout: 120_000 });
  await expect.poll(() => page.evaluate(() => (window as any).__campus.realism().photo), { timeout: 120_000 }).toBeGreaterThan(1);
  await page.getByRole('button', { name: '✕ Exit photo mode' }).click();
  await expect(page.getByTestId('photo-hud')).toHaveCount(0, { timeout: 90_000 });   // software GL: one sample can take seconds
  expect(await page.evaluate(() => (window as any).__campus.realism().photo)).toBeNull();
});
