import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { projects } from "../src/content/projects";
import { pageColors, pages } from "./pages";
import { collectPolicyViolations } from "./policyViolations";
import { desktop } from "./steps";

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

test.describe("pages", () => {
  for (const { path, title } of pages) {
    test(`${path} loads with the title "${title}"`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
    });
  }

  // Most tests visit only the pages in that list, so a missing one is never
  // tested. A new page that isn't a case study still has to be added by hand.
  test("every case study is in the shared list of pages", () => {
    const caseStudies = projects
      .filter(({ caseStudy }) => caseStudy)
      .map(({ slug }) => `/projects/${slug}`);
    expect(caseStudies).not.toEqual([]);
    expect(pages.map(({ path }) => path)).toEqual(
      expect.arrayContaining(caseStudies),
    );
  });

  test("an unknown address shows the 404 page", async ({ page }) => {
    await page.goto("/no-such-page");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Page not found",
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
        await expect(page.locator("body")).toHaveCSS(
          "background-color",
          pageColors[colorScheme],
        );

        // Axe leaves this rule off unless asked: a control's name must contain
        // the words it shows, so voice control can find it by them.
        const results = await new AxeBuilder({ page })
          .options({
            rules: { "label-content-name-mismatch": { enabled: true } },
          })
          .analyze();
        const serious = results.violations.filter(
          (violation) =>
            violation.impact === "serious" || violation.impact === "critical",
        );
        expect(serious).toEqual([]);
      });
    }
  }
});

/**
 * Makes the window wide enough for the portrait, and waits for its last two
 * parts: the sketch, and the color version, which comes 1.2 seconds after the
 * page has loaded. Or for a violation, because what the policy blocks never comes.
 */
async function waitForPortrait(
  page: Page,
  violations: () => Promise<string[]>,
) {
  await page.setViewportSize(desktop);
  const portrait = page.getByRole("img", {
    name: "Mhel Gruezo, in black and white",
  });
  const hasArrived = async () => {
    const files = await page.evaluate(() =>
      performance.getEntriesByType("resource").map(({ name }) => name),
    );
    return (
      files.some((name) => name.endsWith("/portrait/color.webp")) &&
      (await portrait.locator("path").count()) > 0
    );
  };
  await expect
    .poll(async () => (await hasArrived()) || (await violations()).length > 0)
    .toBe(true);
}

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
      if (path === "/") await waitForPortrait(page, violations);
      expect(await violations()).toEqual([]);
    });
  }
});
