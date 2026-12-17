import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Next loads .env.local for the app; load it here too so tests can tell whether Supabase is configured.
for (const file of ['.env.local', '.env.demo.local']) if (existsSync(file)) process.loadEnvFile(file);

// E2E_BASE_URL runs the suite against a deployed site (for example the Vercel production URL) instead of a local server.
const remote = process.env.E2E_BASE_URL?.trim();

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: remote || 'http://localhost:3000' },
  webServer: remote ? undefined : { command: 'npm run dev -- --webpack', url: 'http://localhost:3000', reuseExistingServer: true, timeout: 120_000 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
