import { defineConfig, devices } from '@playwright/test';

const PORT = 8790;

export default defineConfig({
  testDir: 'e2e',
  // One shared local server and one restore limit per address.
  workers: 1,
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}`, viewport: { width: 1280, height: 800 } },
  webServer: {
    // A fresh database for every run. Creating players calls Turnstile's real test endpoint, so this
    // needs a network connection.
    command: [
      'rm -rf .wrangler/e2e',
      'npm run build',
      'wrangler d1 migrations apply DB --local --persist-to .wrangler/e2e',
      `wrangler dev --port ${PORT} --persist-to .wrangler/e2e`,
    ].join(' && '),
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
