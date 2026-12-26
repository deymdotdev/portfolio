import { expect, test, type Page } from "@playwright/test";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

/** The home page's sections, in the order the milestone 1 spec gives. */
const sections = ["Projects", "How I work", "Experience", "About"];

/** The links of the sidebar or the open menu: only one of them is ever visible. */
function sectionLinks(page: Page) {
  return page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("listitem");
}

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
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(sectionLinks(page)).toHaveText(sections);
  });
});
