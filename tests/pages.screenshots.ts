import { expect, test } from "@playwright/test";
import { pages } from "./pages";

// Not part of `npm run check`: playwright.screenshots.config.ts runs this file,
// and the Screenshots workflow uploads the images from every pull request.

for (const { name, path } of pages) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${name} in ${colorScheme} mode`, async ({ page }, testInfo) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // Without the emulation above, the "dark" shots would quietly be light.
      expect(
        await page.evaluate(
          () => matchMedia("(prefers-color-scheme: dark)").matches,
        ),
      ).toBe(colorScheme === "dark");

      await page.evaluate(() => document.fonts.ready.then(() => undefined));

      await page.screenshot({
        path: `screenshots/${name}-${testInfo.project.name}-${colorScheme}.png`,
        fullPage: true,
      });
    });
  }
}
