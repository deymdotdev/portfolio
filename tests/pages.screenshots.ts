import { expect, test } from "@playwright/test";
import { pageColors, pages } from "./pages";

// Not part of `npm run check`: playwright.screenshots.config.ts runs this file,
// and the Screenshots workflow uploads the images from every pull request.

for (const { name, path } of pages) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${name} in ${colorScheme} mode`, async ({ page }, testInfo) => {
      // Reduced motion shows How I work's finished drawing, not a random moment.
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // Without this, a "dark" shot could quietly be of a light page.
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColors[colorScheme],
      );

      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      // Pictures load as a visitor gets near them, and nobody scrolls here.
      await page.evaluate(() =>
        Promise.all(
          [...document.images].map((image) => {
            image.loading = "eager";
            return image.decode();
          }),
        ),
      );

      await page.screenshot({
        path: `screenshots/${name}-${testInfo.project.name}-${colorScheme}.png`,
        fullPage: true,
      });
    });
  }
}
