import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // A basic breakage fails everything; stop early instead of waiting on each test.
  timeout: 20000,
  maxFailures: 6,
  outputDir: '../../test-results',
  use: { baseURL: 'http://127.0.0.1:5201', channel: 'chrome' },
  webServer: { command: 'npm run dev', cwd: import.meta.dirname, url: 'http://127.0.0.1:5201', reuseExistingServer: true },
  projects: [
    { name: 'laptop', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'phone', use: { viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 3 } },
    { name: 'phone-upright', use: { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 } },
  ],
});
