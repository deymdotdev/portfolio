import { expect, test, type Page } from "@playwright/test";

const capstone = "AI Content Generator and Template Hub";
const dailyTimeRecord = "Daily time record and payroll app";
const upNextTitles = ["Photography site", "Diagram learning tool"];
const placeholder = "Placeholder, not a screenshot";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

function projectsSection(page: Page) {
  return page.getByRole("region", { name: "Projects" });
}

function card(page: Page, title: string) {
  return projectsSection(page).getByRole("article", { name: title });
}

test.describe("Projects section", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("comes after the hero, with the heading Projects and the id projects", async ({
    page,
  }) => {
    const section = projectsSection(page);
    await expect(section).toHaveAttribute("id", "projects");
    await expect(
      section.getByRole("heading", { level: 2, name: "Projects" }),
    ).toBeVisible();

    const heroBottom = await page
      .getByRole("region", { name: "Mhel Gruezo" })
      .evaluate((hero) => hero.getBoundingClientRect().bottom);
    const sectionTop = await section.evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    expect(sectionTop).toBeGreaterThanOrEqual(heroBottom);
  });

  test("shows the capstone, then the daily time record, then the Up next lines", async ({
    page,
  }) => {
    const text = (await projectsSection(page).textContent()) ?? "";
    const positions = [capstone, dailyTimeRecord, ...upNextTitles].map(
      (title) => text.indexOf(title),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  test("gives each card its status word", async ({ page }) => {
    await expect(
      card(page, capstone).getByRole("definition").first(),
    ).toHaveText("Finished");
    await expect(
      card(page, dailyTimeRecord).getByRole("definition").first(),
    ).toHaveText("Building");
  });

  test("shows the capstone's years, role and tools", async ({ page }) => {
    const capstoneCard = card(page, capstone);
    await expect(capstoneCard.getByText("2024–2025")).toBeVisible();
    await expect(capstoneCard.getByText("Sole developer")).toBeVisible();
    await expect(
      capstoneCard.getByText("PHP, MySQL, JavaScript, Gemini API"),
    ).toBeVisible();
  });

  test("the daily time record card shows only its title, one line and status", async ({
    page,
  }) => {
    const dailyTimeRecordCard = card(page, dailyTimeRecord);
    await expect(
      dailyTimeRecordCard.getByText(
        "For a small business: tracks attendance and computes salaries",
      ),
    ).toBeVisible();
    // The only fact it has is its status: no years, role or tools.
    await expect(dailyTimeRecordCard.getByRole("term")).toHaveText(["Status"]);
    await expect(dailyTimeRecordCard).not.toContainText(
      /\d{4}|Tools|Role|undefined|·/,
    );
  });

  test("every card has the placeholder in its image area", async ({ page }) => {
    const cards = projectsSection(page).getByRole("article");
    await expect(cards).toHaveCount(2);
    for (const one of await cards.all()) {
      await expect(one.getByText(placeholder)).toBeVisible();
    }
  });

  test("Up next lines have no image, placeholder, status or link", async ({
    page,
  }) => {
    const upNext = projectsSection(page).getByRole("region", {
      name: "Up next",
    });
    for (const title of upNextTitles) {
      await expect(
        upNext.getByRole("heading", { level: 4, name: title }),
      ).toBeVisible();
    }
    await expect(upNext.getByRole("article")).toHaveCount(0);
    await expect(upNext.getByRole("img")).toHaveCount(0);
    await expect(upNext.getByRole("link")).toHaveCount(0);
    await expect(upNext).not.toContainText(placeholder);
    await expect(upNext).not.toContainText(/Finished|Building/);
  });
});

test.describe("the Projects link reaches #projects", () => {
  for (const from of ["/", "/no-such-page"]) {
    test(`from the sidebar on ${from}`, async ({ page }) => {
      await page.setViewportSize(desktop);
      await page.goto(from);
      await page
        .getByRole("navigation", { name: "Sections" })
        .getByRole("link", { name: "Projects" })
        .click();
      await expectAtProjects(page);
    });

    test(`from the menu on ${from}`, async ({ page }) => {
      await page.setViewportSize(phone);
      await page.goto(from);
      await page.getByRole("button", { name: "Menu" }).click();
      await page
        .locator("#menu")
        .getByRole("link", { name: "Projects" })
        .click();
      await expectAtProjects(page);
    });
  }
});

async function expectAtProjects(page: Page) {
  await expect(page).toHaveURL("/#projects");
  const section = projectsSection(page);
  await expect(section).toBeFocused();
  await expect(
    section.getByRole("heading", { level: 2, name: "Projects" }),
  ).toBeInViewport();
}
