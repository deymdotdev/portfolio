import { expect, test } from "@playwright/test";

// axe in light and dark mode is covered in site.spec.ts.

test.describe("type and color", () => {
  for (const [colorScheme, background] of [
    ["light", "rgb(244, 242, 238)"], // #F4F2EE
    ["dark", "rgb(23, 23, 23)"], // #171717
  ] as const) {
    test(`the page background follows the system setting in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        background,
      );
    });
  }

  test("every font is served by the site itself, one file for each style", async ({
    page,
    baseURL,
  }) => {
    const fontRequests: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "font") fontRequests.push(request.url());
    });

    await page.goto("/");
    // The page doesn't use every style yet, so ask the browser for each one.
    const loaded = await page.evaluate(async () => {
      const styles = [
        '400 1em "Schibsted Grotesk"',
        '500 1em "Schibsted Grotesk"',
        '600 1em "Schibsted Grotesk"',
        '400 1em "Newsreader"',
        'italic 400 1em "Newsreader"',
        '600 1em "Newsreader"',
        '400 1em "Geist Mono"',
      ];
      const faces = await Promise.all(
        styles.map((s) => document.fonts.load(s)),
      );
      return faces.map((found) => found.length);
    });
    expect(loaded, "each style finds exactly one face").toEqual([
      1, 1, 1, 1, 1, 1, 1,
    ]);

    const paths = fontRequests.map((url) => {
      expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
      return new URL(url).pathname;
    });
    expect([...new Set(paths)].sort()).toEqual([
      "/fonts/geist-mono-400.woff2",
      "/fonts/newsreader-400-italic.woff2",
      "/fonts/newsreader-400.woff2",
      "/fonts/newsreader-600.woff2",
      "/fonts/schibsted-grotesk-400.woff2",
      "/fonts/schibsted-grotesk-500.woff2",
      "/fonts/schibsted-grotesk-600.woff2",
    ]);
  });

  test("the built CSS has a sized fallback face for each font", async ({
    page,
  }) => {
    await page.goto("/");
    const fallbacks = await page.evaluate(() =>
      [...document.styleSheets]
        .flatMap((sheet) => [...sheet.cssRules])
        .filter((rule) => rule instanceof CSSFontFaceRule)
        .map((rule) => ({
          family: rule.style.getPropertyValue("font-family").replace(/"/g, ""),
          sizeAdjust: rule.style.getPropertyValue("size-adjust"),
        }))
        .filter(({ family }) => family.endsWith(" Fallback")),
    );

    // Worked out by hand from the font files' metrics and Capsize's numbers
    // for the local fonts: web average width ÷ local average width, each as a
    // share of its em. Schibsted 954/2048 ÷ Arial 913/2048; Newsreader
    // 857/2000 ÷ Georgia 913/2048; Geist Mono 600/1000 ÷ Courier New 1229/2048.
    expect(fallbacks).toEqual([
      { family: "Schibsted Grotesk Fallback", sizeAdjust: "104.49%" },
      { family: "Newsreader Fallback", sizeAdjust: "96.12%" },
      { family: "Geist Mono Fallback", sizeAdjust: "99.98%" },
    ]);
  });
});
