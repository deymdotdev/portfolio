import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// The temporary grain: a noise tile behind the content. The content security
// policy and axe in both modes are covered in site.spec.ts, on every page.

/** One property of the grain layer, read from its computed style. */
function grainStyle(page: Page, property: string) {
  return page.evaluate(
    (property) =>
      getComputedStyle(document.body, "::before").getPropertyValue(property),
    property,
  );
}

// The switch is the class on <body> in index.html. When the grain is switched
// off, these tests skip, so switching it off stays a single change.
const grainOn = /<body class="grain">/.test(
  readFileSync(new URL("../index.html", import.meta.url), "utf8"),
);

test.describe("grain", () => {
  test.skip(!grainOn, "the grain is switched off in index.html");

  test("is a noise tile the site serves as an image file", async ({
    page,
    request,
    baseURL,
  }) => {
    await page.goto("/");
    expect(await grainStyle(page, "background-image")).toBe(
      `url("${new URL("/grain.png", baseURL).href}")`,
    );

    const tile = await request.get("/grain.png");
    expect(tile.status()).toBe(200);
    expect(tile.headers()["content-type"]).toBe("image/png");
  });

  for (const [colorScheme, opacity, ink] of [
    ["light", "0.22", [0x1c, 0x1a, 0x18]], // #1C1A18
    ["dark", "0.3", [0xe9, 0xe7, 0xe3]], // #E9E7E3
  ] as const) {
    test(`sits behind the content with overlay blend at ${opacity} in ${colorScheme} mode, and shows through the card`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");

      expect(await grainStyle(page, "mix-blend-mode")).toBe("overlay");
      expect(await grainStyle(page, "opacity")).toBe(opacity);
      expect(await grainStyle(page, "z-index")).toBe("-1");

      // The card is ink at 4%, so the grain shows through it. Browsers round
      // the channels differently, so they're compared as numbers.
      const card = await page
        .locator(".bg-card")
        .first()
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      const channels = card.match(
        /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)$/,
      );
      expect(channels, `the card's color is ${card}`).not.toBeNull();
      const [red, green, blue, alpha] = channels!.slice(1).map(Number);
      expect(red).toBeCloseTo(ink[0] / 255, 5);
      expect(green).toBeCloseTo(ink[1] / 255, 5);
      expect(blue).toBeCloseTo(ink[2] / 255, 5);
      expect(alpha).toBe(0.04);
    });
  }

  test("is off in forced-colors mode", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/");
    expect(await grainStyle(page, "display")).toBe("none");
  });

  test("is off in print", async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    await page.goto("/");
    expect(await grainStyle(page, "display")).toBe("none");
  });
});
