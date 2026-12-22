import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { headersForPath } from "../vercel-headers.ts";

const pages = [
  { path: "/", title: "Mhel Gruezo · Front-end Developer" },
  { path: "/no-such-page", title: "Page not found · Mhel Gruezo" },
];

test.describe("pages", () => {
  test("home loads with its title", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Mhel Gruezo · Front-end Developer");
  });

  test("an unknown address shows the 404 page", async ({ page }) => {
    await page.goto("/no-such-page");
    await expect(page).toHaveTitle("Page not found · Mhel Gruezo");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Page not found",
    );
  });

  test("home shows the name, role line and email link", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Mhel Gruezo",
    );
    await expect(
      page.getByText(
        "Front-end developer. I plan the work, direct AI agents, and review every change before it ships.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Email me" })).toHaveAttribute(
      "href",
      "mailto:mhelgruezo@gmail.com",
    );
  });
});

test.describe("accessibility", () => {
  for (const { path } of pages) {
    for (const colorScheme of ["light", "dark"] as const) {
      test(`axe finds no serious problems on ${path} in ${colorScheme} mode`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        const results = await new AxeBuilder({ page }).analyze();
        const serious = results.violations.filter(
          (violation) =>
            violation.impact === "serious" || violation.impact === "critical",
        );
        expect(serious).toEqual([]);
      });
    }
  }
});

test.describe("indexing and headers", () => {
  test("the robots meta tag says noindex", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
  });

  for (const { path } of pages) {
    test(`${path} is sent with X-Robots-Tag: noindex`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.headers()["x-robots-tag"]).toBe("noindex");
    });

    test(`${path} is sent with the content security policy from vercel.json and runs under it`, async ({
      page,
    }) => {
      const violations = await collectPolicyViolations(page);
      const response = await page.goto(path);

      const expected = headersForPath(path)["Content-Security-Policy"];
      expect(
        expected,
        "vercel.json sets a content security policy",
      ).toBeTruthy();
      expect(response?.headers()["content-security-policy"]).toBe(expected);

      // The heading is rendered by the app's script, so this proves the script ran.
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await violations()).toEqual([]);
    });
  }
});

/** Records content security policy violations from the moment the page starts loading. */
async function collectPolicyViolations(page: Page) {
  await page.addInitScript(() => {
    const found: string[] = [];
    (window as unknown as { __cspViolations: string[] }).__cspViolations =
      found;
    document.addEventListener("securitypolicyviolation", (event) => {
      found.push(
        `${event.violatedDirective} blocked ${event.blockedURI || "inline code"}`,
      );
    });
  });
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { __cspViolations: string[] }).__cspViolations,
    );
}
