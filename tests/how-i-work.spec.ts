import { expect, test, type Page } from "@playwright/test";

const repo = "https://github.com/deymdotdev/portfolio";
const steps = [
  "Brief",
  "Grilling",
  "Spec",
  "Tickets",
  "Agent drafts",
  "Checks and my review",
  "Merge and release",
];

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

function section(page: Page) {
  return page.getByRole("region", { name: "How I work", exact: true });
}

/** The steps: the items of the section's ordered list. */
function stepItems(page: Page) {
  return section(page).locator("ol > li");
}

test.describe("How I work", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("has the heading How I work and the id how-i-work", async ({ page }) => {
    await expect(section(page)).toHaveAttribute("id", "how-i-work");
    await expect(
      section(page).getByRole("heading", { level: 2, name: "How I work" }),
    ).toBeVisible();
  });

  test("shows the seven steps in order, as a numbered list", async ({
    page,
  }) => {
    await expect(stepItems(page)).toHaveCount(steps.length);
    await expect(stepItems(page).getByRole("heading", { level: 3 })).toHaveText(
      steps,
    );
  });

  test("links every step to one commit, issue or pull request in the repo", async ({
    page,
  }) => {
    // A permalink, never a file on a branch: main changes, so a branch link
    // would stop showing what the step describes.
    const permalink = new RegExp(
      `^${repo}/(commit/[0-9a-f]{40}|issues/\\d+|pull/\\d+(/commits/[0-9a-f]{40})?)$`,
    );
    for (const step of steps) {
      await expect(
        section(page).getByRole("link", { name: `See this step: ${step}` }),
      ).toHaveAttribute("href", permalink);
    }
  });

  test("links to the repo with How I built this", async ({ page }) => {
    await expect(
      section(page).getByRole("link", { name: "How I built this" }),
    ).toHaveAttribute("href", repo);
  });
});

test.describe("the How I work link reaches the section", () => {
  test("from the sidebar", async ({ page }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Sections" })
      .getByRole("link", { name: "How I work" })
      .click();
    await expectAtSection(page);
  });

  test("from the menu", async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .locator("#menu")
      .getByRole("link", { name: "How I work" })
      .click();
    await expectAtSection(page);
  });
});

async function expectAtSection(page: Page) {
  await expect(page).toHaveURL("/#how-i-work");
  await expect(section(page)).toBeFocused();
  await expect(
    section(page).getByRole("heading", { level: 2, name: "How I work" }),
  ).toBeInViewport();
}
