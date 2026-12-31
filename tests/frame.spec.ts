import { expect, test, type Page } from "@playwright/test";
import { pages } from "./pages";
import { bottomBarOf, desktop, phone, sidebarOf, sidebarRole } from "./steps";

const email = "mhelgruezo@gmail.com";
const github = "https://github.com/deymdotdev";
const linkedin = "https://www.linkedin.com/in/mhelgruezo";
const repo = "https://github.com/deymdotdev/portfolio";
const statusLine =
  "Available now · junior front-end roles · remote or on-site · Philippines (UTC+8)";

/**
 * Makes the page longer than the screen, as it is once the sections arrive.
 * The filler goes at the very end, so even the footer can scroll to the top.
 */
async function makePageLong(page: Page) {
  await page.evaluate(() => {
    const filler = document.createElement("div");
    filler.style.height = "3000px";
    document.body.append(filler);
  });
}

test.describe("skip link", () => {
  test("appears on the first Tab and moves focus to the content", async ({
    page,
  }) => {
    await page.goto("/");
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).not.toBeInViewport();

    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport({ ratio: 1 });

    await page.keyboard.press("Enter");
    await expect(page.locator("#content")).toBeFocused();
    await expect(page.getByRole("main")).toHaveAttribute("id", "content");
  });
});

test.describe("frame at each width", () => {
  test("at 390px the bottom bar shows and the sidebar doesn't", async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    await expect(bottomBarOf(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(sidebarRole, { exact: true })).toBeHidden();
  });

  test("at 1280px the sidebar shows and the bottom bar doesn't", async ({
    page,
  }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    await expect(page.getByText(sidebarRole, { exact: true })).toBeVisible();
    await expect(bottomBarOf(page)).toBeHidden();
  });
});

test.describe("name line", () => {
  for (const path of ["/projects/ai-content-generator", "/no-such-page"]) {
    test(`at 390px on ${path}, shows the name at the top, scrolls away and links home`, async ({
      page,
    }) => {
      await page.setViewportSize(phone);
      await page.goto(path);
      const name = page
        .getByRole("banner")
        .getByRole("link", { name: "Mhel Gruezo" });
      await expect(name).toBeInViewport({ ratio: 1 });
      const heading = page.getByRole("heading", { level: 1 });
      const [nameBox, headingBox] = [
        (await name.boundingBox())!,
        (await heading.boundingBox())!,
      ];
      expect(nameBox.y + nameBox.height).toBeLessThan(headingBox.y);

      await page.keyboard.press("End");
      await expect(name).not.toBeInViewport();
      await page.keyboard.press("Home");
      await name.click();
      await expect(page).toHaveURL("/");
    });
  }

  test("isn't on the home page at 390px, nor anywhere at 1280px", async ({
    page,
  }) => {
    const name = page.getByRole("link", { name: "Mhel Gruezo" });
    await page.setViewportSize(phone);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(name).toHaveCount(0);
    // Only the sidebar's there.
    await page.setViewportSize(desktop);
    await page.goto("/no-such-page");
    await expect(name).toHaveCount(1);
    await expect(
      sidebarOf(page).getByRole("link", { name: "Mhel Gruezo" }),
    ).toBeVisible();
  });
});

test.describe("sidebar at 1280px", () => {
  test("has the email, GitHub and LinkedIn", async ({ page }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    const sidebar = sidebarOf(page);
    await expect(sidebar.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(sidebar.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      github,
    );
    await expect(
      sidebar.getByRole("link", { name: "LinkedIn" }),
    ).toHaveAttribute("href", linkedin);
  });
});

test.describe("back to the top of home", () => {
  for (const [name, viewport, link] of [
    ["the name in the sidebar", desktop, "Mhel Gruezo"],
    ["Home in the bottom bar", phone, "Home"],
  ] as const) {
    test(`with ${name}, from lower down the home page`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await page.evaluate(() => window.scrollTo(0, 1000));

      await page.getByRole("link", { name: link }).click();

      await expect(page).toHaveURL("/");
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    });
  }
});

test.describe("footer", () => {
  for (const { path } of pages) {
    test(`is on ${path} with the status line`, async ({ page }) => {
      await page.goto(path);
      const footer = page.getByRole("contentinfo");
      await expect(footer).toHaveAttribute("id", "contact");
      await expect(footer.getByText(statusLine)).toBeVisible();
    });
  }

  test("links to email, LinkedIn, GitHub and how the site was built", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(
      footer.getByRole("link", { name: "LinkedIn" }),
    ).toHaveAttribute("href", linkedin);
    await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      github,
    );
    await expect(
      footer.getByRole("link", { name: "How I built this" }),
    ).toHaveAttribute("href", repo);
  });
});

test.describe("scrolling", () => {
  test("a hash jump at phone width leaves the heading fully in view, clear of the bottom bar, and focuses the section", async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    await makePageLong(page);
    await page.evaluate(() => window.scrollTo(0, 2500));

    // A hash typed into the address bar on the same page.
    await page.evaluate(() => {
      location.hash = "contact";
    });

    const heading = page.getByRole("heading", { name: "Contact" });
    await expect(heading).toBeInViewport({ ratio: 1 });
    const bar = (await bottomBarOf(page).boundingBox())!;
    const box = (await heading.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
    await expect(page.getByRole("contentinfo")).toBeFocused();
  });

  test("an address with a hash opens at that section and focuses it", async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await page.goto("/#contact");
    await expect(page.getByRole("contentinfo")).toBeFocused();
  });

  test("a new page opens at the top, and Back restores the scroll position", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    await page.goto("/no-such-page");
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(200);

    // The bottom bar is in view, so the click doesn't scroll first.
    await bottomBarOf(page).getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL("/");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL("/no-such-page");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(200);
  });
});

test.describe("404 page", () => {
  test("says the page doesn't exist and links to the home page and to email", async ({
    page,
  }) => {
    await page.goto("/no-such-page");
    const main = page.getByRole("main");
    await expect(
      main.getByText(
        "This page doesn’t exist. It may have moved, or the address has a typo.",
      ),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Go to the home page" }),
    ).toHaveAttribute("href", "/");
    await expect(main.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
  });
});
