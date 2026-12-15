import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 300_000, expect: { timeout: 15_000 }, retries: 0, workers: 1, reporter: [['list']],
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3100', trace: 'retain-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }, { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ }],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: 'npm run start -- -p 3100', url: 'http://127.0.0.1:3100', reuseExistingServer: true, timeout: 120_000 },
});
