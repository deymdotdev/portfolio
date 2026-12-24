import { expect, test, type Page } from "@playwright/test";
import { sections } from "../src/content/site";

const path = "/projects/ai-content-generator";
const email = "mhelgruezo@gmail.com";
const headings = [
  "Summary",
  "The problem",
  "My role",
  "What I built",
  "How the AI step works",
  "Results",
  "Tools",
  "How I’d build it today",
];

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

function cardLink(page: Page) {
  return page
    .getByRole("region", { name: "Projects" })
    .getByRole("article", { name: "AI Content Generator and Template Hub" })
    .getByRole("link", {
      name: "Read the case study: AI Content Generator and Template Hub",
      exact: true,
    });
}

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

test.describe("case study", () => {
  test("opens with the full title, then the eight parts in order", async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "AI-Driven Website Content Generator and Personalized Template Selection Hub for BoydTech Design",
    );
    await expect(
      page.getByRole("main").getByRole("heading", { level: 2 }),
    ).toHaveText(headings);
  });

  test("“← Projects” leads to the home page’s Projects section", async ({
    page,
  }) => {
    await page.goto(path);
    await page
      .getByRole("main")
      .getByRole("link", { name: "Projects" })
      .click();

    await expect(page).toHaveURL("/#projects");
    await expect(
      page.getByRole("heading", { level: 2, name: "Projects" }),
    ).toBeInViewport();
  });

  test("ends with the email, then the footer", async ({ page }) => {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(
      main.getByRole("button", { name: "Copy address" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });
});

test.describe("from the capstone card", () => {
  test("opens the case study at the top, and Back returns to where the visitor was", async ({
    page,
  }) => {
    await page.goto("/");
    // Scroll down the whole home page first: the case study must not keep
    // the home page's scroll position. Then bring the link into view, as a
    // visitor scrolling back up to it would.
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await cardLink(page).scrollIntoViewIfNeeded();
    const homePosition = await scrollY(page);
    expect(homePosition).toBeGreaterThan(0);

    await cardLink(page).click();
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle(
      "AI Content Generator and Template Hub · Mhel Gruezo",
    );
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL("/");
    await expect.poll(() => scrollY(page)).toBe(homePosition);
  });
});

test.describe("section links on the case study reach the home page", () => {
  for (const { id, label } of sections) {
    test(`${label}, from the sidebar at 1280px`, async ({ page }) => {
      await page.setViewportSize(desktop);
      await page.goto(path);
      await page
        .getByRole("navigation", { name: "Sections" })
        .getByRole("link", { name: label })
        .click();
      await expectAtSection(page, id);
    });

    test(`${label}, from the menu at 390px`, async ({ page }) => {
      await page.setViewportSize(phone);
      await page.goto(path);
      await page.getByRole("button", { name: "Menu" }).click();
      await page.locator("#menu").getByRole("link", { name: label }).click();
      await expectAtSection(page, id);
    });
  }
});

async function expectAtSection(page: Page, id: string) {
  await expect(page).toHaveURL(`/#${id}`);
  const section = page.locator(`#${id}`);
  await expect(section).toBeFocused();
  await expect(section.getByRole("heading").first()).toBeInViewport();
}
