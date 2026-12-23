import { expect, test, type Page } from "@playwright/test";

const email = "mhelgruezo@gmail.com";
const statusLine =
  "Available now for junior front-end roles · remote or on-site · Quezon City (PH time)";

function heroParts(page: Page) {
  return [
    page.getByRole("heading", { level: 1, name: "Mhel Gruezo" }),
    page.getByText(
      "Front-end developer. I plan the work, direct AI agents, and review every change before it ships.",
    ),
    page.getByText(/^I build websites with React/),
    page.getByRole("link", { name: "Email me" }),
    page.getByText(statusLine),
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

  test("Email me and the address both mail the right address", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Email me" })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(page.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
  });

  test("the status line shows at phone width but not in the hero at 1280px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByText(statusLine)).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByText(statusLine)).toBeHidden();
  });
});

test.describe("email copy button", () => {
  test("puts the address on the clipboard and announces it", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "Only Chromium lets a test grant clipboard access.",
    );
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");

    await page.getByRole("button", { name: "Copy address" }).click();

    await expect(page.getByRole("status")).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      email,
    );
  });

  test("says so and selects the address when the clipboard write fails", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () =>
        Promise.reject(new DOMException("Denied", "NotAllowedError"));
    });
    await page.goto("/");

    await page.getByRole("button", { name: "Copy address" }).click();

    await expect(page.getByRole("status")).toHaveText(/Couldn't copy/);
    expect(await page.evaluate(() => String(window.getSelection()))).toBe(
      email,
    );
  });
});
