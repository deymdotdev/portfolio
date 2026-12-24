import { expect, test, type Locator, type Page } from "@playwright/test";

const resume = "/Mhel-Gruezo-Resume.pdf";
const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

/** Each place the resume is linked from, with the width it shows at. */
const places = [
  {
    name: "the hero",
    viewport: desktop,
    find: (page: Page) => page.getByRole("region", { name: "Mhel Gruezo" }),
  },
  {
    name: "the sidebar at 1280px",
    viewport: desktop,
    find: (page: Page) => page.getByRole("banner"),
  },
  {
    name: "the menu at 390px",
    viewport: phone,
    find: (page: Page) => page.locator("#menu"),
  },
  {
    name: "the footer",
    viewport: desktop,
    find: (page: Page) => page.getByRole("contentinfo"),
  },
];

test.describe("resume link", () => {
  for (const { name, viewport, find } of places) {
    test(`is in ${name} and opens the PDF in a new tab`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      if (viewport === phone) {
        await page.getByRole("button", { name: "Menu" }).click();
      }
      await expectResumeLink(find(page), "Resume (PDF), opens in a new tab");
    });
  }

  test("ends the work list in Experience, with its own words", async ({
    page,
  }) => {
    await page.goto("/");
    await expectResumeLink(
      page.getByRole("region", { name: "Experience" }),
      "Full details in my resume (PDF), opens in a new tab",
    );
  });
});

test("the resume is sent as a PDF, with X-Robots-Tag: noindex", async ({
  request,
}) => {
  const response = await request.get(resume);
  expect(response.status()).toBe(200);
  // A missing file would also answer 200, with the app's HTML page.
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["x-robots-tag"]).toBe("noindex");
});

async function expectResumeLink(place: Locator, accessibleName: string) {
  const link = place.getByRole("link", { name: "resume (PDF)" });
  await expect(link).toBeVisible();
  await expect(link).toHaveAccessibleName(accessibleName);
  await expect(link).toHaveAttribute("href", resume);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener");
  await expect(link).not.toHaveAttribute("download");
}
