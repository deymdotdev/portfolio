import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { desktop, phone, sidebarOf } from "./steps";

// The full email contact: on the 404 page's main content and in the footer,
// which every page has. The sidebar's variant shares the same component.
const email = "mhelgruezo@gmail.com";
const path = "/no-such-page";

const places = [
  { name: "the 404 page", within: (page: Page) => page.getByRole("main") },
  { name: "the footer", within: (page: Page) => page.getByRole("contentinfo") },
];

for (const { name, within } of places) {
  test.describe(`email contact in ${name}`, () => {
    test("shows the address as a link that mails it", async ({ page }) => {
      await page.goto(path);
      await expect(
        within(page).getByRole("link", { name: email }),
      ).toHaveAttribute("href", `mailto:${email}`);
    });

    test("the copy button is named Copy address and shows that label on keyboard focus", async ({
      page,
    }) => {
      await page.goto(path);
      const button = within(page).getByRole("button", { name: "Copy address" });
      await expect(button).toHaveAccessibleName("Copy address");

      const label = button.getByText("Copy address");
      await expect(label).toBeHidden();
      await within(page).getByRole("link", { name: email }).focus();
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      await expect(label).toBeVisible();
    });

    test("at phone width the button is at least 24×24px, clear of the link, and a tap on it doesn't follow the link", async ({
      page,
    }) => {
      await page.setViewportSize(phone);
      await page.goto(path);
      const link = within(page).getByRole("link", { name: email });
      const button = within(page).getByRole("button", { name: "Copy address" });

      const buttonBox = (await button.boundingBox())!;
      const linkBox = (await link.boundingBox())!;
      expect(buttonBox.width).toBeGreaterThanOrEqual(24);
      expect(buttonBox.height).toBeGreaterThanOrEqual(24);
      expect(buttonBox.x).toBeGreaterThanOrEqual(linkBox.x + linkBox.width);

      // Record what the tap lands on, and keep the page from leaving.
      await page.evaluate(() => {
        window.__clickedLinks = [];
        document.addEventListener(
          "click",
          (event) => {
            const link = (event.target as Element).closest("a");
            if (link) {
              window.__clickedLinks.push(link.href);
              event.preventDefault();
            }
          },
          true,
        );
      });
      // Touch where there is touch; a click in the desktop project.
      if (test.info().project.use.hasTouch) {
        await button.tap();
      } else {
        await button.click();
      }

      await expect(within(page).getByRole("status")).not.toBeEmpty();
      expect(await page.evaluate(() => window.__clickedLinks)).toEqual([]);
    });

    test("the copy button puts the address on the clipboard and announces it", async ({
      page,
      context,
      browserName,
    }) => {
      test.skip(
        browserName !== "chromium",
        "Only Chromium lets a test grant clipboard access.",
      );
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto(path);

      await within(page).getByRole("button", { name: "Copy address" }).click();

      await expect(within(page).getByRole("status")).toHaveText("Copied");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        email,
      );
    });

    test("while Copied shows, the button's label and name both say Copied", async ({
      page,
      context,
      browserName,
    }) => {
      test.skip(
        browserName !== "chromium",
        "Only Chromium lets a test grant clipboard access.",
      );
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto(path);
      await within(page).getByRole("link", { name: email }).focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      const button = within(page).getByRole("button", { name: "Copied" });

      await expect(within(page).getByRole("status")).toHaveText("Copied");
      await expect(button.getByText("Copied", { exact: true })).toBeVisible();
      await expect(button.getByText("Copy address")).toHaveCount(0);
      await expect(button).toHaveAccessibleName("Copied");
    });
  });
}

test.describe("right after a successful copy", () => {
  test.skip(
    () => test.info().project.name !== "chromium-desktop",
    "Needs a mouse, and only Chromium lets a test grant clipboard access.",
  );

  for (const { place, css, label, findPlace } of [
    {
      place: "the sidebar",
      css: "header",
      label: "Copy address",
      findPlace: sidebarOf,
    },
    {
      place: "the hero",
      css: "main section:has(h1)",
      label: "Copy the address",
      findPlace: (page: Page) =>
        page.getByRole("region", { name: "Mhel Gruezo" }),
    },
  ]) {
    test(`the button in ${place} is called what it shows, "Copied", and axe finds nothing`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize(desktop);
      await page.goto("/");
      const within = findPlace(page);
      if (place === "the hero") {
        await within.getByRole("link", { name: "Email me" }).click();
      }
      await within.getByRole("button", { name: label }).click();

      // Voice control finds a button by the words on it.
      const button = within.getByRole("button", { name: "Copied" });
      await expect(button).toHaveAccessibleName("Copied");
      await expect(button.getByText("Copied", { exact: true })).toBeVisible();
      // One status region says it, and the button is not inside one.
      await expect(
        within.getByRole("status").filter({ hasText: "Copied" }),
      ).toHaveText(["Copied"]);
      await expect(within.getByRole("status").getByRole("button")).toHaveCount(
        0,
      );

      // The rule is off unless asked for. A button named by its own text
      // passes it by having nothing to compare, so the name is checked above.
      // Only this place: "Copied" shows for 4 seconds, and the whole page can
      // take axe longer. site.spec.ts checks the rest.
      const { violations } = await new AxeBuilder({ page })
        .include(css)
        .options({
          rules: { "label-content-name-mismatch": { enabled: true } },
        })
        .analyze();
      const found = violations.filter(
        ({ id, impact }) =>
          id === "label-content-name-mismatch" ||
          impact === "serious" ||
          impact === "critical",
      );
      expect(found).toEqual([]);
      // Still the same moment: "Copied" goes away after a few seconds.
      await expect(button).toHaveAccessibleName("Copied");

      await expect(
        within.getByRole("button", { name: label }),
        "the usual name comes back",
      ).toBeVisible();
    });
  }
});

test("says so and selects the address when the clipboard write fails", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () =>
      Promise.reject(new DOMException("Denied", "NotAllowedError"));
  });
  await page.goto(path);
  const main = page.getByRole("main");

  await main.getByRole("button", { name: "Copy address" }).click();

  await expect(main.getByRole("status")).toHaveText(/Couldn’t copy/);
  expect(await page.evaluate(() => String(window.getSelection()))).toBe(email);
});

declare global {
  interface Window {
    /** Filled in the browser by the tap test. */
    __clickedLinks: string[];
  }
}
