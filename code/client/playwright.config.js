import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const useExternalServer = Boolean(process.env.E2E_BASE_URL);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45000,
  expect: {
    timeout: 10000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  ...(useExternalServer
    ? {}
    : {
        webServer: [
          {
            command: 'node src/scripts/startDemo.js',
            cwd: '../server',
            url: 'http://localhost:5000/api/v1/health',
            timeout: 120000,
            reuseExistingServer: !process.env.CI,
            env: {
              ...process.env,
              PORT: '5000',
              CLIENT_URL: 'http://localhost:5173',
            },
          },
          {
            command: 'npm run dev -- --port 5173 --strictPort',
            cwd: '.',
            url: 'http://localhost:5173',
            timeout: 60000,
            reuseExistingServer: !process.env.CI,
          },
        ],
      }),
});
