import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { onThisComputer } from './e2e/guard';

const PORT = 8100;
const chromium = '/opt/pw-browsers/chromium';
const database = (role: string) => { const name = `ASCEND_E2E_${role.toUpperCase()}_URL`; return onThisComputer(name, process.env[name] ?? `postgresql+psycopg://ascend_${role}:ascend_${role}_dev@localhost:5433/ascend_e2e`); };

// Letters and colours are drawn the same way on every computer, or a picture from one could not be compared on another.
const ALIKE = ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb'];

// Another server than the one below: the lab's, on this computer as well, which signs its own certificate.
const elsewhere = process.env.ASCEND_E2E_URL ? onThisComputer('ASCEND_E2E_URL', process.env.ASCEND_E2E_URL) : undefined;
if (process.env.ASCEND_E2E_OWNER_URL) onThisComputer('ASCEND_E2E_OWNER_URL', process.env.ASCEND_E2E_OWNER_URL);
const lab = Boolean(elsewhere?.startsWith('https://localhost'));

/** Runs against the production build served by the real API and PostgreSQL. */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  timeout: 45_000,
  expect: { timeout: 8_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  snapshotPathTemplate: '{testDir}/looks/{arg}{ext}',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: elsewhere ?? `http://localhost:${PORT}`,
    ignoreHTTPSErrors: lab,
    locale: 'ar-EG',
    timezoneId: 'Africa/Cairo',
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: { ...(existsSync(chromium) ? { executablePath: chromium } : {}), args: [...ALIKE, ...(lab ? ['--ignore-certificate-errors'] : [])] },
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1360, height: 860 } }, testIgnore: /gate/ },
    // Between the two: the phone's navigation with the space of a page. What can go wrong there is how a page looks and fills.
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 }, hasTouch: true }, testMatch: /(access|steady|first|road|part)\.spec/ },
  ],
  webServer: elsewhere ? undefined : {
    command: `uv run alembic upgrade head && uv run uvicorn ascend.main:create_app --factory --port ${PORT} --log-level warning`,
    cwd: '../api',
    url: `http://localhost:${PORT}/api/v1/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      ASCEND_ENV: 'test',
      ASCEND_DATABASE_URL: database('app'),
      ASCEND_OWNER_DATABASE_URL: database('owner'),
      ASCEND_PUBLIC_URL: `http://localhost:${PORT}`,
      ASCEND_DATA_DIR: 'node_modules/.cache/e2e-data',
      ASCEND_RATE_LIMITS: 'false',
      ASCEND_ARGON2_MEMORY_KIB: '8192',
      ASCEND_MIN_FREE_RAM_GB: '0.3',
      // The tests of the road, the parts and the labs study the subjects that came before.
      ASCEND_OLD_STARTERS: 'true',
    },
  },
});
