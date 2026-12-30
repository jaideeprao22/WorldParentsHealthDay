import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test',
  testMatch: '**/*.spec.js',
  timeout: 45000,
  workers: 2,
  use: {
    baseURL: 'https://127.0.0.1:3271',
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command: 'node scripts/serve.js --preview --https',
    env: { PORT: '3271', HOST: '127.0.0.1' },
    url: 'https://127.0.0.1:3271',
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
  },
});
