import { expect, test, type Page } from "@playwright/test";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

function region(page: Page, name: string) {
  return page.getByRole("region", { name, exact: true });
}

test.describe("Experience and About", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("come after Projects, in home order", async ({ page }) => {
    await expect(region(page, "About")).toBeVisible();
    // The How I work ticket adds its section between Projects and Experience.
    const headings = await page
      .getByRole("main")
      .getByRole("heading", { level: 2 })
      .allTextContents();
    expect(
      headings.filter((heading) =>
        ["Projects", "Experience", "About"].includes(heading),
      ),
    ).toEqual(["Projects", "Experience", "About"]);
  });

  test("there are three certificate cards, and none is a C++ course", async ({
    page,
  }) => {
    const cards = region(page, "Experience").getByRole("article");
    await expect(cards.getByRole("heading")).toHaveText([
      "DevNet Associate",
      "Cybersecurity Essentials",
      "NDG Linux Unhatched",
    ]);
    for (const card of await cards.all()) {
      await expect(card).toContainText("Cisco Networking Academy");
      await expect(card).toContainText("2022");
    }
    await expect(page.locator("body")).not.toContainText("C++");
  });

  test("each Verify link opens that certificate's own badge, and a certificate without a badge has none", async ({
    page,
  }) => {
    // Badge addresses from the owner's public Credly profile.
    for (const [certificate, badge] of [
      ["DevNet Associate", "1fe55b64-c727-4e91-b6d4-2bd5fdec73cd"],
      ["Cybersecurity Essentials", "ef8c6178-c8c7-417e-a863-dbb8800288a4"],
    ]) {
      await expect(
        page
          .getByRole("article", { name: certificate })
          .getByRole("link", { name: "Verify" }),
      ).toHaveAttribute("href", `https://www.credly.com/badges/${badge}`);
    }
    // NDG Linux Unhatched is a partner course with no badge on Credly.
    await expect(
      page
        .getByRole("article", { name: "NDG Linux Unhatched" })
        .getByRole("link"),
    ).toHaveCount(0);
  });

  test("the full Credly profile link points to the owner's profile", async ({
    page,
  }) => {
    await expect(
      region(page, "Experience").getByRole("link", { name: "on Credly" }),
    ).toHaveAttribute("href", "https://www.credly.com/users/mhelgruezo");
  });

  test("About lists the current stack", async ({ page }) => {
    await expect(
      region(page, "About")
        .getByRole("list", { name: "Current stack" })
        .getByRole("listitem"),
    ).toHaveText([
      "React",
      "TypeScript",
      "JavaScript",
      "Tailwind CSS",
      "HTML",
      "CSS",
      "Vite",
      "Git and GitHub",
      "Figma",
      "Claude Code",
      "OpenCode",
    ]);
  });

  test("the full name appears exactly once on the page", async ({ page }) => {
    await expect(region(page, "About")).toContainText("Mhel Albert Gruezo");
    const text = (await page.locator("body").textContent()) ?? "";
    expect(text.match(/Mhel Albert Gruezo/gi)).toHaveLength(1);
  });
});

test("About keeps all of a paragraph's text when the full name repeats, and each name out of auto-translation", async ({
  page,
}) => {
  // The real text has the name once, so repeat it in the script the page loads.
  await page.route("**/*.js", async (route) => {
    const response = await route.fetch();
    const script = await response.text();
    await route.fulfill({
      response,
      body: script.replace(
        "Away from code,",
        "Start Mhel Albert Gruezo middle Mhel Albert Gruezo end.",
      ),
    });
  });
  await page.goto("/");

  const paragraph = region(page, "About")
    .getByRole("paragraph")
    .filter({ hasText: "Start" });
  await expect(paragraph).toHaveText(
    "Start Mhel Albert Gruezo middle Mhel Albert Gruezo end. I’m into photography and streetwear. I speak English and Filipino.",
  );
  await expect(paragraph.locator('[translate="no"]')).toHaveText([
    "Mhel Albert Gruezo",
    "Mhel Albert Gruezo",
  ]);
});

test.describe("section links reach their sections", () => {
  for (const [label, id] of [
    ["Experience", "experience"],
    ["About", "about"],
  ]) {
    test(`${label}, from the sidebar`, async ({ page }) => {
      await page.setViewportSize(desktop);
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Sections" })
        .getByRole("link", { name: label })
        .click();
      await expectAtSection(page, label, id);
    });

    test(`${label}, from the menu`, async ({ page }) => {
      await page.setViewportSize(phone);
      await page.goto("/");
      await page.getByRole("button", { name: "Menu" }).click();
      await page.locator("#menu").getByRole("link", { name: label }).click();
      await expectAtSection(page, label, id);
    });
  }
});

async function expectAtSection(page: Page, label: string, id: string) {
  await expect(page).toHaveURL(`/#${id}`);
  const section = region(page, label);
  await expect(section).toBeFocused();
  await expect(
    section.getByRole("heading", { level: 2, name: label }),
  ).toBeInViewport();
}
