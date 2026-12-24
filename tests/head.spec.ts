import { expect, test } from "@playwright/test";

const description =
  "Front-end developer in the Philippines. I plan the work, direct AI agents, and review every change. React, TypeScript, Tailwind. Available now.";
const previewImage = "https://mhelgruezo.vercel.app/link-preview.png";

test.describe("description and link preview", () => {
  const tags = [
    ['meta[name="description"]', description],
    ['meta[property="og:title"]', "Mhel Gruezo · Front-end Developer"],
    ['meta[property="og:description"]', description],
    ['meta[property="og:image"]', previewImage],
    ['meta[name="twitter:card"]', "summary_large_image"],
  ];

  for (const [selector, content] of tags) {
    test(`${selector} has the exact text`, async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(selector)).toHaveAttribute("content", content);
    });
  }
});

test("the preview image loads as a 1200×630 PNG", async ({ request }) => {
  // The tags name the live address; the test server has the same file.
  const response = await request.get(new URL(previewImage).pathname);
  expect(response.status()).toBe(200);
  // A missing file would also answer 200, with the app's HTML page.
  expect(response.headers()["content-type"]).toBe("image/png");

  // A PNG's size is in its header: width, then height, from byte 16.
  const png = await response.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test.describe("favicon files", () => {
  const files = [
    ['link[rel="icon"][type="image/svg+xml"]', "/favicon.svg", "image/svg+xml"],
    ['link[rel="icon"][sizes="32x32"]', "/favicon.ico", "image/x-icon"],
    ['link[rel="apple-touch-icon"]', "/apple-touch-icon.png", "image/png"],
  ];

  for (const [selector, path, type] of files) {
    test(`${path} is linked and loads as ${type}`, async ({
      page,
      request,
    }) => {
      await page.goto("/");
      await expect(page.locator(selector)).toHaveAttribute("href", path);

      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe(type);
    });
  }
});
