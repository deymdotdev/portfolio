import { expect, test } from "@playwright/test";
import { desktop, openPhoneNavigation, phone, sectionLinks } from "./steps";

/** The home page's sections, in the order the milestone 1 spec gives. */
const sections = ["Projects", "How I work", "Experience", "About"];

test.describe("home page order", () => {
  for (const viewport of [desktop, phone]) {
    test(`at ${viewport.width}px: hero, the four sections, then the footer`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");

      // Each part opens with its heading: the hero's is the name, at level 1,
      // and the footer's is Contact.
      const headings = page.locator("h1, h2");
      await expect(headings).toHaveText([
        "Mhel Gruezo",
        ...sections,
        "Contact",
      ]);

      // On screen too, not only in the HTML.
      const tops = await headings.evaluateAll((all) =>
        all.map((heading) => heading.getBoundingClientRect().top),
      );
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
    });
  }

  test("the sidebar lists the sections in the same order", async ({ page }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    await expect(sectionLinks(page)).toHaveText(sections);
  });

  test("the menu lists the sections in the same order", async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    await openPhoneNavigation(page);
    await expect(sectionLinks(page)).toHaveText(sections);
  });
});
