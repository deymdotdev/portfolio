import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// Read straight from vercel.json, not through vercel-headers.ts, which the
// preview server uses to send the headers (see CODING_STANDARDS.md).
const vercelConfig = JSON.parse(
  readFileSync(new URL("../vercel.json", import.meta.url), "utf8"),
) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const expectedPolicy = vercelConfig.headers
  .find((rule) => rule.source === "/(.*)")
  ?.headers.find((header) => header.key === "Content-Security-Policy")?.value;

const pages = [
  { path: "/", title: "Mhel Gruezo · Front-end Developer" },
  { path: "/no-such-page", title: "Page not found · Mhel Gruezo" },
];

test.describe("pages", () => {
  for (const { path, title } of pages) {
    test(`${path} loads with the title "${title}"`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
    });
  }

  test("an unknown address shows the 404 page", async ({ page }) => {
    await page.goto("/no-such-page");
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

      expect(
        expectedPolicy,
        "vercel.json sets a content security policy for every path",
      ).toBeTruthy();
      expect(response?.headers()["content-security-policy"]).toBe(
        expectedPolicy,
      );

      // The heading is rendered by the app's script, so this proves the script ran.
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await violations()).toEqual([]);
    });
  }
});

declare global {
  interface Window {
    /** Filled in the browser by collectPolicyViolations. */
    __cspViolations: string[];
  }
}

/** Records content security policy violations from the moment the page starts loading. */
async function collectPolicyViolations(page: Page) {
  await page.addInitScript(() => {
    const found: string[] = [];
    window.__cspViolations = found;
    document.addEventListener("securitypolicyviolation", (event) => {
      found.push(
        `${event.violatedDirective} blocked ${event.blockedURI || "inline code"}`,
      );
    });
  });
  return () => page.evaluate(() => window.__cspViolations);
}
