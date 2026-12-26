import { expect, test, type Locator, type Page } from "@playwright/test";
import { pages } from "./pages";

const email = "mhelgruezo@gmail.com";
const github = "https://github.com/deymdotdev";
const linkedin = "https://www.linkedin.com/in/mhelgruezo";
const repo = "https://github.com/deymdotdev/portfolio";
const statusLine =
  "Available now · junior front-end roles · remote or on-site · Philippines (UTC+8)";
/** The short role shows only in the sidebar, so it marks the sidebar. */
const sidebarRole = "Front-end Developer";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

function menuButton(page: Page) {
  return page.getByRole("button", { name: "Menu" });
}

function sidebarOf(page: Page) {
  return page.getByRole("banner").filter({ hasText: sidebarRole });
}

/**
 * How wide the focus ring is on the left of a control, in whole CSS pixels, at
 * its narrowest: 0 if it is missing anywhere along the control's height.
 * Light mode only, where the ring is #60101a.
 */
async function narrowestLeftRing(page: Page, control: Locator) {
  const box = (await control.boundingBox())!;
  // The ring is 2px wide, 3px away from the control: 7px holds its left side.
  const top = Math.ceil(box.y);
  const clip = {
    x: Math.floor(box.x) - 7,
    y: top,
    width: 7,
    height: Math.floor(box.y + box.height) - top,
  };
  const image = await page.screenshot({ clip });
  const narrowest = await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const { width, height } = bitmap;
    const context = new OffscreenCanvas(width, height).getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    // The page is about 227 away from the ring's color. The limit lets in the
    // blended pixels where the ring's corners start to curve.
    const isRing = (x: number, y: number) =>
      [0x60, 0x10, 0x1a].every(
        (value, channel) =>
          Math.abs(data[(y * width + x) * 4 + channel] - value) < 150,
      );
    const widths = Array.from(
      { length: height },
      (_, y) =>
        Array.from({ length: width }, (_, x) => isRing(x, y)).filter(Boolean)
          .length,
    );
    return Math.min(...widths);
  }, image.toString("base64"));
  // Phones have more than one screen pixel per CSS pixel.
  const scale = await page.evaluate(() => devicePixelRatio);
  return Math.round(narrowest / scale);
}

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
  test("at 390px the top bar shows and the sidebar doesn't", async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    await expect(menuButton(page)).toBeVisible();
    await expect(page.getByText(sidebarRole, { exact: true })).toBeHidden();
  });

  test("at 1280px the sidebar shows and the top bar doesn't", async ({
    page,
  }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    await expect(page.getByText(sidebarRole, { exact: true })).toBeVisible();
    await expect(menuButton(page)).toBeHidden();
  });
});

test.describe("menu at 390px", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
  });

  test("opens, then closes on Escape and returns focus to the Menu button", async ({
    page,
  }) => {
    const menu = page.locator("#menu");
    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("link").first()).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test("closes when a link is chosen and returns focus to the Menu button", async ({
    page,
  }) => {
    // Stay on the page after the click: the test is about the menu, not GitHub.
    await page.evaluate(() =>
      window.addEventListener("click", (event) => event.preventDefault()),
    );
    const menu = page.locator("#menu");
    await menuButton(page).click();
    await menu.getByRole("link", { name: "GitHub" }).click();

    await expect(menu).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test("closes when focus moves on to the page, and leaves focus there", async ({
    page,
  }) => {
    const menu = page.locator("#menu");
    await menuButton(page).click();
    const links = menu.getByRole("link");
    await links.first().focus();
    // Tab through the menu's links and one step past the last.
    for (let i = 0; i < (await links.count()); i++) {
      await page.keyboard.press("Tab");
    }

    await expect(menu).toBeHidden();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("link", { name: "Email me" })).toBeFocused();
  });

  test("holds the email as its address, GitHub and LinkedIn", async ({
    page,
  }) => {
    await menuButton(page).click();
    const menu = page.locator("#menu");
    await expect(menu.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(
      menu.getByRole("button", { name: "Copy address" }),
    ).toHaveCount(0);
    await expect(menu.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      github,
    );
    await expect(menu.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      linkedin,
    );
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

  test("the focus ring shows on the left of every link and button, not cut off", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "In Safari, Tab skips links.");
    await page.setViewportSize(desktop);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const sidebar = sidebarOf(page);
    const controls = await sidebar.locator("a, button").all();
    expect(controls.length).toBeGreaterThan(0);

    await page.keyboard.press("Tab"); // the skip link, before the sidebar
    for (const control of controls) {
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
      expect(
        await narrowestLeftRing(page, control),
        `the ring's left side, beside "${await control.innerText()}"`,
      ).toBeGreaterThanOrEqual(2);
    }
  });
});

test.describe("the name goes to the top of home", () => {
  for (const [width, viewport] of [
    ["1280px (sidebar)", desktop],
    ["390px (top bar)", phone],
  ] as const) {
    test(`at ${width}, from lower down the home page`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await makePageLong(page);
      await page.evaluate(() => window.scrollTo(0, 1000));

      await page.getByRole("link", { name: "Mhel Gruezo" }).click();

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
  test("a hash jump at phone width leaves the heading fully below the top bar and focuses the section", async ({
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
    const bar = await page.getByRole("banner").boundingBox();
    const box = await heading.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height);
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

    // The top bar's name stays in view, so the click doesn't scroll first.
    await page.getByRole("link", { name: "Mhel Gruezo" }).click();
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
