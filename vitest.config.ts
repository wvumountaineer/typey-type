import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => {
  const migrations = await readD1Migrations('./migrations');
  return {
    test: {
      // The api tests start a Worker and the content tests deal thousands of rounds; 5 s fails on a busy machine.
      testTimeout: 30_000,
      projects: [
        { test: { name: 'unit', include: ['test/unit/**/*.test.ts'] } },
        {
          plugins: [
            cloudflareTest({
              wrangler: { configPath: './wrangler.jsonc' },
              miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
            }),
          ],
          test: { name: 'api', include: ['test/api/**/*.test.ts'] },
        },
      ],
    },
  };
});
