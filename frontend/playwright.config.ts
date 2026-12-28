import { defineConfig, devices } from "@playwright/test";
import { E2E_PORT, E2E_SECRET, E2E_URL } from "./e2e/session";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // The dev server compiles each page on its first visit.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: E2E_URL,
    ...devices["Desktop Chrome"],
    // Set PLAYWRIGHT_CHANNEL=chrome to use an installed Chrome instead of Playwright's own download.
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: `npm run dev -- --port ${E2E_PORT}`,
    url: E2E_URL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      // Its own port, output folder, and secrets, so it never touches a `next dev` that is already running.
      NEXT_DIST_DIR: ".next-build-check",
      NEXTAUTH_URL: E2E_URL,
      NEXTAUTH_SECRET: E2E_SECRET,
      // No API here: signed-in tests answer /api/caissa themselves.
      CAISSA_API_URL: "",
    },
  },
});
