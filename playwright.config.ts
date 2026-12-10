import { defineConfig, devices } from "@playwright/test";

/**
 * Tests run against the built site, not the dev server: the build is what
 * Workers Builds deploys, and it keeps the suite off port 5173 so a dev server
 * can stay running. The browser projects use `vite preview` (no Worker, so no
 * lock, and feedback in memory). The `hosting` project checks status codes and
 * headers under the real Worker (`wrangler dev`, lock off). The lock itself is
 * tested on its own with `bun run test:unit`.
 */
const hosting = /hosting\.spec\.ts$/;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: "html",
  use: {
    baseURL: "http://localhost:4181",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: hosting,
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
      testIgnore: hosting,
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
      testIgnore: hosting,
    },
    // Status codes and headers from the built site as Cloudflare serves it.
    {
      name: "hosting",
      testMatch: hosting,
      use: { baseURL: "http://localhost:4182" },
    },
  ],
  // Started one after the other, so the second serves the first one's build.
  webServer: [
    {
      command: "bun run build && bun run preview:static",
      url: "http://localhost:4181",
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // The port is set in wrangler.jsonc. Lock off: the lock has its own
      // unit tests, and these check what an open site serves.
      command: "bun run preview --var SITE_LOCK:off",
      url: "http://localhost:4182",
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
