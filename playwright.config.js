import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test',
  testMatch: '**/*.spec.js',
  timeout: 45000,
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:3271',
    reducedMotion: 'reduce',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command: 'node scripts/serve.js --preview',
    env: { PORT: '3271', HOST: '127.0.0.1' },
    url: 'http://127.0.0.1:3271',
    reuseExistingServer: false,
  },
});
