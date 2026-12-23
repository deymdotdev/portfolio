import { expect, test } from "@playwright/test";

// The 404 page is the first place with the full email contact. The sidebar
// and footer add more later; these tests stay on the 404 page's main content.
const email = "mhelgruezo@gmail.com";
const path = "/no-such-page";

test.describe("email contact on the 404 page", () => {
  test("shows the address as a link that mails it", async ({ page }) => {
    await page.goto(path);
    await expect(
      page.getByRole("main").getByRole("link", { name: email }),
    ).toHaveAttribute("href", `mailto:${email}`);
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
    const main = page.getByRole("main");

    await main.getByRole("button", { name: "Copy address" }).click();

    await expect(main.getByRole("status")).toHaveText("Copied");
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
    await page.goto(path);
    const main = page.getByRole("main");

    await main.getByRole("button", { name: "Copy address" }).click();

    await expect(main.getByRole("status")).toHaveText(/Couldn’t copy/);
    expect(await page.evaluate(() => String(window.getSelection()))).toBe(
      email,
    );
  });
});
