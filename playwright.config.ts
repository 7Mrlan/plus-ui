import { defineConfig } from 'playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: '.codex/tmp/playwright-results',
  timeout: 30_000,
  expect: {
    timeout: 5_000
  },
  workers: 1,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'corepack pnpm@10.0.0 exec vite --mode development --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/login',
    reuseExistingServer: false,
    timeout: 120_000
  }
});
