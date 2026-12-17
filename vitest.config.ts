import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Inline projects ignore root test options, so each takes this. The api tests start a Worker and the content tests deal
// thousands of rounds; the 5 s default timed out on a busy machine.
const testTimeout = 30_000;

export default defineConfig(async () => {
  const migrations = await readD1Migrations('./migrations');
  return {
    test: {
      projects: [
        { test: { name: 'unit', include: ['test/unit/**/*.test.ts'], testTimeout } },
        {
          plugins: [
            cloudflareTest({
              wrangler: { configPath: './wrangler.jsonc' },
              miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
            }),
          ],
          test: { name: 'api', include: ['test/api/**/*.test.ts'], testTimeout },
        },
      ],
    },
  };
});
