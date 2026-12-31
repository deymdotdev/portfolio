import { defineConfig, devices } from "@playwright/test";

// Not 4173, Vite's own preview port, so the tests also run while a preview is open.
// TEST_PORT sets another one, so copies of the site can be tested side by side.
const port = Number(process.env.TEST_PORT ?? 4273);

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The retry shows whether a failure repeats. Passing on it still fails the check.
  failOnFlakyTests: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-phone", use: { ...devices["Pixel 7"] } },
    { name: "webkit-phone", use: { ...devices["iPhone 15"] } },
  ],
  // A fresh production build, served by Vite's preview server with the headers
  // from vercel.json. Building here means the tests never run against an old build,
  // and a folder of its own means building or previewing dist/ can't disturb them.
  // --bypass-lock: Vite otherwise refuses a second preview of the same project.
  webServer: {
    command: `npm run build -- --outDir test-dist && npm run preview -- --outDir test-dist --port ${port} --strictPort --bypass-lock`,
    port,
    reuseExistingServer: false,
  },
});
