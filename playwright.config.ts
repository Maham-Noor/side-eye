import { defineConfig, devices } from '@playwright/test'

// Uses the Chrome already on this computer, so there is no browser to download.
const channel = 'chrome'
const port = 5191

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel } },
  ],
  // The production build, which `npm run test:e2e` makes first.
  webServer: { command: 'npm run start', url: `http://localhost:${port}`, reuseExistingServer: false },
})
