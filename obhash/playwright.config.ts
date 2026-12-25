import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run in a Chrome window you can watch, against the dev server you started yourself (npm run dev).
// What they cover and how they stay away from real data: docs/technical/testing.md
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  outputDir: "test-results",
  workers: 1, // one window at a time
  timeout: 90_000, // the dev server builds a page on its first visit
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: "chrome",
    headless: false,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    serviceWorkers: "block", // a service worker could answer requests before the fake API sees them
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
  ],
});
