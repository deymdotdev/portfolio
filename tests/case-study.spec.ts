import { expect, test, type Page } from "@playwright/test";
import { sections } from "../src/content/site";
import { pageColors } from "./pages";
import { allScreens, screenRows } from "./screens";
import {
  expectAtSection,
  expectNoSidewaysScroll,
  followSectionLink,
  phone,
  scrollY,
} from "./steps";

const path = "/projects/ai-content-generator";
const email = "mhelgruezo@gmail.com";
const headings = [
  "Summary",
  "The problem",
  "My role",
  "What I built",
  "How the AI step works",
  "Results",
  "Tools",
  "How I’d build it today",
];

function cardLink(page: Page) {
  return page
    .getByRole("region", { name: "Projects" })
    .getByRole("article", { name: "AI Content Generator and Template Hub" })
    .getByRole("link", {
      name: "Read the case study: AI Content Generator and Template Hub",
      exact: true,
    });
}

test.describe("case study", () => {
  test("opens with the full title, then the eight parts in order", async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "AI-Driven Website Content Generator and Personalized Template Selection Hub for BoydTech Design",
    );
    await expect(
      page.getByRole("main").getByRole("heading", { level: 2 }),
    ).toHaveText(headings);
  });

  test("“← Projects” leads to the home page’s Projects section", async ({
    page,
  }) => {
    await page.goto(path);
    await page
      .getByRole("main")
      .getByRole("link", { name: "Projects" })
      .click();

    await expect(page).toHaveURL("/#projects");
    await expect(
      page.getByRole("heading", { level: 2, name: "Projects" }),
    ).toBeInViewport();
  });

  test("ends with the email, then the footer", async ({ page }) => {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(
      main.getByRole("button", { name: "Copy address" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });
});

/** The part of the case study under this heading. */
function partOf(page: Page, heading: string) {
  return page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: heading, exact: true }),
  });
}

/** A row of screens, by its name. */
function rowOf(page: Page, name: string) {
  return page.getByRole("list", { name, exact: true });
}

test.describe("the rows of screens", () => {
  test("each row sits in its part, right after the words it proves, with the approved words and alt texts", async ({
    page,
  }) => {
    await page.goto(path);
    for (const { row, part, after, before, screens } of screenRows) {
      const list = partOf(page, part).getByRole("list", { name: row });
      const found = await list.getByRole("listitem").evaluateAll((items) =>
        items.map((item) => ({
          alt: item.querySelector("img")!.alt,
          file: item.querySelector("img")!.getAttribute("src"),
          words: [...item.querySelectorAll("p")].map((p) => p.textContent),
        })),
      );
      expect(found, row).toEqual(
        screens.map(({ file, title, line, alt }) => ({
          alt,
          file: `/screens/${file}-small.webp`,
          words: [title, line],
        })),
      );

      // The words just before it and just after it, in reading order.
      const text = (await partOf(page, part).textContent()) ?? "";
      const places = [after, screens[0].title, screens.at(-1)!.line, before];
      const positions = places.map((words) => text.indexOf(words));
      expect(positions, `${row}: all of it is there`).not.toContain(-1);
      expect(positions, `${row}: in this order`).toEqual(
        [...positions].sort((a, b) => a - b),
      );
    }
  });

  test("the honesty note comes after the Summary, with the approved words only", async ({
    page,
  }) => {
    await page.goto(path);
    const text = (await page.getByRole("main").textContent()) ?? "";
    const note =
      "The screens on this page come from a private demo copy with made-up data. Its templates were made for the demo, and its AI drafts are real Gemini answers, saved in advance, from a newer model than the original’s.";
    const positions = ["A web platform for BoydTech", note, "The problem"].map(
      (words) => text.indexOf(words),
    );
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    // The whole paragraph, so nothing is added to it.
    await expect(page.getByText(note, { exact: true })).toBeVisible();
  });

  test("a small picture loads only as the visitor gets near it, and moves nothing", async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on("request", (request) => requested.push(request.url()));
    // The browser decides what is near, up to a few windows away. On a phone
    // the last row is further than that.
    await page.setViewportSize(phone);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForLoadState("networkidle");
    const isRequested = (file: string) =>
      requested.some((url) => url.endsWith(`/screens/${file}-small.webp`));
    expect(isRequested("11-draft-history")).toBe(false);
    const pageHeight = () =>
      page.evaluate(() => document.documentElement.scrollHeight);
    const height = await pageHeight();

    for (const { file, alt } of allScreens) {
      const picture = page.getByRole("img", { name: alt, exact: true });
      await picture.scrollIntoViewIfNeeded();
      // It loaded: a broken picture has no size of its own.
      await expect
        .poll(() =>
          picture.evaluate((image) => (image as HTMLImageElement).naturalWidth),
        )
        .toBe(720);
      expect(isRequested(file)).toBe(true);
    }
    expect(await pageHeight()).toBe(height);
  });

  test("after the last picture, half an empty frame shows from 640px, and none on phones", async ({
    page,
  }) => {
    for (const { width, shown } of [
      { width: 640, shown: 152 }, // half of the 304px picture
      { width: phone.width, shown: 0 },
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const row = rowOf(page, "Client side");
      await row.evaluate((element) =>
        element.scrollTo({ left: 9999, behavior: "instant" }),
      );
      // Hidden from screen readers, so it has no role to find it by.
      const frames = row.locator("li[aria-hidden=true]");
      await expect(frames).toHaveCount(1);
      const inView = () =>
        frames.evaluate((element) => {
          const { left, right } = element.getBoundingClientRect();
          return Math.min(right, innerWidth) - Math.max(left, 0);
        });
      await expect.poll(inView, `at ${width}px`).toBeCloseTo(shown, 0);
      for (const { row } of screenRows) {
        await expect(
          page.getByRole("button", {
            name: `Next screen: ${row}`,
            exact: true,
          }),
        ).toHaveCount(shown ? 1 : 0);
      }
      await expectNoSidewaysScroll(page);
    }
  });

  for (const [colorScheme, filter] of [
    ["light", "none"],
    ["dark", "brightness(0.86)"],
  ] as const) {
    test(`the small screens have the filter ${filter} in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColors[colorScheme],
      );
      for (const { alt } of allScreens) {
        await expect(
          page.getByRole("img", { name: alt, exact: true }),
        ).toHaveCSS("filter", filter);
      }
    });
  }
});

test.describe("from the capstone card", () => {
  test("opens the case study at the top, and Back returns to where the visitor was", async ({
    page,
  }) => {
    await page.goto("/");
    // Scroll down the whole home page first: the case study must not keep
    // the home page's scroll position. Then bring the link into view, as a
    // visitor scrolling back up to it would.
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await cardLink(page).scrollIntoViewIfNeeded();
    const homePosition = await scrollY(page);
    expect(homePosition).toBeGreaterThan(0);

    await cardLink(page).click();
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle(
      "AI Content Generator and Template Hub · Mhel Gruezo",
    );
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL("/");
    await expect.poll(() => scrollY(page)).toBe(homePosition);
  });
});

test.describe("section links on the case study reach the home page", () => {
  for (const { id, label } of sections) {
    test(`${label}, from the sidebar at 1280px`, async ({ page }) => {
      await followSectionLink(page, "sidebar", path, label);
      await expectAtSection(page, label, id);
    });

    test(`${label}, from the bottom bar at 390px`, async ({ page }) => {
      await followSectionLink(page, "bottom bar", path, label);
      await expectAtSection(page, label, id);
    });
  }
});
