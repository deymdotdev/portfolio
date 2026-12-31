import { expect, test, type Page } from "@playwright/test";
import { sections } from "../src/content/site";
import { desktop, sidebarOf } from "./steps";

// Which item the navigation marks. The links themselves are followed in each
// section's own tests.

const caseStudy = "/projects/ai-content-generator";
const notFound = "/no-such-page";

/** The names of the marked links, as a screen reader hears them. */
function marked(page: Page) {
  return page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link")
    .and(page.locator("[aria-current=true]"));
}

/** Scrolls by hand, with the arrow keys, until the section's top is `share` down the window or higher. */
async function scrollDownTo(page: Page, id: string, share: number) {
  const top = () =>
    page
      .locator(`#${id}`)
      .evaluate((it) => it.getBoundingClientRect().top / innerHeight);
  await expect(async () => {
    if ((await top()) > share) await page.keyboard.press("ArrowDown");
    expect(await top()).toBeLessThanOrEqual(share);
  }).toPass({ intervals: [20], timeout: 20_000 });
}

test.describe("the sidebar marks where the visitor is", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(desktop);
  });

  test("nothing at the hero, then each section in turn, and About at the page's end", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(marked(page)).toHaveCount(0);

    let before: string[] = [];
    for (const { id, label } of sections.slice(0, 3)) {
      // Just before the line at 40% of the window, then just past it.
      await scrollDownTo(page, id, 0.5);
      await expect(marked(page)).toHaveText(before);
      await scrollDownTo(page, id, 0.4);
      await expect(marked(page)).toHaveText([label]);
      before = [label];
    }
    await page.keyboard.press("End");
    await expect(marked(page)).toHaveText(["About"]);
  });

  test("Projects on the whole case study", async ({ page }) => {
    await page.goto(caseStudy);
    await expect(marked(page)).toHaveText(["Projects"]);
    await page.keyboard.press("End");
    await expect(page.getByRole("contentinfo")).toBeInViewport();
    await expect(marked(page)).toHaveText(["Projects"]);
  });

  test("nothing on the 404", async ({ page }) => {
    await page.goto(notFound);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(marked(page)).toHaveCount(0);
  });
});

test("at 1280 × 580 the whole sidebar is in view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 580 });
  await page.goto("/");
  const sidebar = sidebarOf(page);
  for (const part of [
    sidebar.getByRole("link", { name: "Mhel Gruezo" }),
    ...sections.map(({ label }) => sidebar.getByRole("link", { name: label })),
    sidebar.getByText("Available now · junior front-end roles"),
    sidebar.getByRole("link", { name: "mhelgruezo@gmail.com" }),
    sidebar.getByRole("link", { name: "Resume (PDF)" }),
    sidebar.getByRole("link", { name: "GitHub" }),
    sidebar.getByRole("link", { name: "LinkedIn" }),
    sidebar.getByRole("group", { name: "Theme" }),
  ]) {
    await expect(part).toBeInViewport({ ratio: 1 });
  }
  const hidden = await sidebar.evaluate(
    (it) => it.scrollHeight - it.clientHeight,
  );
  expect(hidden, "how far the sidebar itself scrolls").toBe(0);
});
