import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

// Screenshots of every page for pull request review: the same server as the
// tests, but only *.screenshots.ts files, at desktop, tablet and phone size.
export default defineConfig({
  ...base,
  testMatch: "**/*.screenshots.ts",
  retries: 0,
  reporter: "list",
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "tablet",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 820, height: 1180 },
        hasTouch: true,
      },
    },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
