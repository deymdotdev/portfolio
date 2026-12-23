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

  // One style at a time, each on a fresh page that holds only the built
  // stylesheet: no app text and no preloads, so the only font the browser
  // fetches is the one asked for. Swapped @font-face URLs fail here.
  for (const [style, file] of [
    ['400 1em "Schibsted Grotesk"', "/fonts/schibsted-grotesk-400.woff2"],
    ['500 1em "Schibsted Grotesk"', "/fonts/schibsted-grotesk-500.woff2"],
    ['600 1em "Schibsted Grotesk"', "/fonts/schibsted-grotesk-600.woff2"],
    ['400 1em "Newsreader"', "/fonts/newsreader-400.woff2"],
    ['italic 400 1em "Newsreader"', "/fonts/newsreader-400-italic.woff2"],
    ['600 1em "Newsreader"', "/fonts/newsreader-600.woff2"],
    ['400 1em "Geist Mono"', "/fonts/geist-mono-400.woff2"],
  ]) {
    test(`${style} is served by the site itself from ${file}`, async ({
      page,
      request,
      baseURL,
    }) => {
      // The real built stylesheet, as the home page links it.
      const html = await (await request.get("/")).text();
      const stylesheet = html.match(/href="([^"]+\.css)"/)?.[1];
      expect(stylesheet, "the home page links a stylesheet").toBeTruthy();

      await page.route("/font-test", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<!doctype html><link rel="stylesheet" href="${stylesheet}">`,
        }),
      );
      const fontRequests: string[] = [];
      page.on("request", (sent) => {
        if (sent.resourceType() === "font") fontRequests.push(sent.url());
      });

      await page.goto("/font-test");
      const faces = await page.evaluate(
        async (style) => (await document.fonts.load(style)).length,
        style,
      );

      expect(faces, "the style finds exactly one face").toBe(1);
      expect(fontRequests).toEqual([new URL(file, baseURL).href]);
    });
  }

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
