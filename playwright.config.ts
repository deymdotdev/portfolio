import { defineConfig, devices } from "@playwright/test";

// Not 4173, Vite's own preview port, so the tests also run while a preview is open.
// TEST_PORT sets another one, so copies of the site can be tested side by side.
const port = Number(process.env.TEST_PORT ?? 4273);

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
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
  // from vercel.json. Building here means the tests never run against an old dist/.
  // --bypass-lock: Vite otherwise refuses a second preview of the same project.
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort --bypass-lock`,
    port,
    reuseExistingServer: false,
  },
});
