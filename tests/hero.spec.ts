import { expect, test, type Page } from "@playwright/test";

const email = "mhelgruezo@gmail.com";
const statusLine =
  "Available now · junior front-end roles · remote worldwide or on-site · Philippines (UTC+8)";

/** The hero, found by its name. The sidebar and footer repeat some of its parts. */
function heroOf(page: Page) {
  return page.getByRole("region", { name: "Mhel Gruezo" });
}

function heroParts(page: Page) {
  const hero = heroOf(page);
  return [
    hero.getByRole("heading", { level: 1, name: "Mhel Gruezo" }),
    hero.getByText(
      "I’m a front-end developer who builds with AI agents, from planning to code review.",
    ),
    hero.getByText(
      "I enjoy shaping a rough idea into a website that’s clear, fast and easy to use.",
    ),
    hero.getByRole("link", { name: "Email me" }),
    hero.getByText(statusLine),
  ];
}

test.describe("hero", () => {
  test("shows name, role line, introduction, Email me and the status line, in that order", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    let previousTop = -1;
    for (const part of heroParts(page)) {
      await expect(part).toBeVisible();
      const box = await part.boundingBox();
      expect(box!.y).toBeGreaterThan(previousTop);
      previousTop = box!.y;
    }
  });

  test("Email me mails the right address", async ({ page }) => {
    await page.goto("/");
    await expect(
      heroOf(page).getByRole("link", { name: "Email me" }),
    ).toHaveAttribute("href", `mailto:${email}`);
  });

  test("shows no email address and no copy button", async ({ page }) => {
    await page.goto("/");
    const hero = heroOf(page);
    await expect(hero.getByRole("link", { name: "Email me" })).toBeVisible();
    await expect(hero.getByText(email)).toHaveCount(0);
    await expect(
      hero.getByRole("button", { name: "Copy address" }),
    ).toHaveCount(0);
  });

  test("the status line shows at phone width but not in the hero at 1280px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const hero = heroOf(page);
    await expect(hero.getByText(statusLine)).toBeVisible();

    // From 1024px the sidebar shows the status line instead.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(hero).toBeVisible();
    await expect(hero.getByText(statusLine)).toBeHidden();
  });
});
