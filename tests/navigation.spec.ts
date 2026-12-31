import { expect, test, type Page } from "@playwright/test";
import { sections } from "../src/content/site";
import { pressTab } from "./focusFrame";
import { pages } from "./pages";
import {
  bottomBarOf,
  namesOf,
  navigations,
  phone,
  sectionLinks,
  sidebarOf,
} from "./steps";

// Which item each navigation marks, and how the bottom bar comes and goes. The
// section links are followed in each section's own tests, and the focus frame
// inside the bar is checked in links-focus.spec.ts.

const caseStudy = "/projects/ai-content-generator";
const notFound = "/no-such-page";

/** The names of the marked links, as a screen reader says them. */
function marked(page: Page) {
  return namesOf(sectionLinks(page).and(page.locator("[aria-current=true]")));
}
async function expectMarked(page: Page, ...names: string[]) {
  await expect.poll(() => marked(page)).toEqual(names);
}

/** Scrolls by hand with a key, and waits until the page is still: browsers glide. */
async function scrollWith(page: Page, key: string) {
  await page.keyboard.press(key);
  await page.evaluate(async () => {
    let still = 0;
    for (let last = scrollY; still < 10; last = scrollY) {
      await new Promise(requestAnimationFrame);
      still = scrollY === last ? still + 1 : 0;
    }
  });
}

/** Scrolls by hand, a page and then a line at a time, until the section's top is `share` down the window or higher. */
async function scrollDownTo(page: Page, id: string, share: number) {
  const top = () =>
    page
      .locator(`#${id}`)
      .evaluate((it) => it.getBoundingClientRect().top / innerHeight);
  await expect(async () => {
    const left = (await top()) - share;
    if (left > 0) {
      await scrollWith(page, left > 1 ? "PageDown" : "ArrowDown");
    }
    expect(await top()).toBeLessThanOrEqual(share);
  }).toPass({ intervals: [0], timeout: 25_000 });
}

/** Taps an item, as a finger or a mouse does. */
function followInBar(page: Page, name: string) {
  return bottomBarOf(page).getByRole("link", { name }).click();
}

/** What each navigation marks where the two differ. No name: nothing is marked. */
const ends = {
  sidebar: { hero: [], homeEnd: ["About"], caseStudyEnd: ["Projects"] },
  "bottom bar": {
    hero: ["Home"],
    homeEnd: ["Contact"],
    caseStudyEnd: ["Contact"],
  },
};

for (const name of ["sidebar", "bottom bar"] as const) {
  const { hero, homeEnd, caseStudyEnd } = ends[name];

  test.describe(`the ${name} marks where the visitor is`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(navigations[name].viewport);
    });

    test("at the hero, in each section in turn, and at the page's end", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectMarked(page, ...hero);

      let before = hero;
      for (const { id, label } of sections) {
        // Just before the line at 40% of the window, then just past it.
        await scrollDownTo(page, id, 0.5);
        await expectMarked(page, ...before);
        // In the sidebar's window the page ends before About gets that far.
        if (name === "sidebar" && id === "about") break;
        await scrollDownTo(page, id, 0.4);
        await expectMarked(page, label);
        before = [label];
      }
      await scrollWith(page, "End");
      await expectMarked(page, ...homeEnd);
    });

    test("on the case study", async ({ page }) => {
      await page.goto(caseStudy);
      await expectMarked(page, "Projects");
      await scrollWith(page, "End");
      await expect(page.getByText("How I built this")).toBeInViewport();
      await expectMarked(page, ...caseStudyEnd);
    });

    test("on the 404, where it marks nothing", async ({ page }) => {
      await page.goto(notFound);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectMarked(page);
      await scrollWith(page, "End");
      await expect(page.getByText("How I built this")).toBeInViewport();
      await expectMarked(page);
    });
  });
}

test("the hero is marked at the top of a tall window too, where Projects is past the line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/");
  const top = await page
    .locator("#projects")
    .evaluate((it) => it.getBoundingClientRect().top / innerHeight);
  expect(top, "Projects is past the line").toBeLessThan(0.4);
  await expectMarked(page, "Home");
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

test.describe("the bottom bar", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(phone);
  });
  const expectShown = (page: Page) =>
    expect(bottomBarOf(page)).toBeInViewport({ ratio: 1 });
  const expectGone = (page: Page) =>
    expect(bottomBarOf(page)).not.toBeInViewport();

  test("hides on scroll down, returns on scroll up, and shows at the page's end", async ({
    page,
  }) => {
    await page.goto("/");
    await expectShown(page);
    await scrollWith(page, "PageDown");
    await expectGone(page);
    await scrollWith(page, "ArrowUp");
    await expectShown(page);
    await scrollWith(page, "PageDown");
    await expectGone(page);
    await scrollWith(page, "End");
    await expectShown(page);
  });

  test("stays after a tap, until the visitor scrolls by hand", async ({
    page,
  }) => {
    // The jump glides here, so the bar has a long scroll down to stay through.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    // A scroll by hand before the tap: down, and up for the bar.
    await expectShown(page);
    await scrollWith(page, "PageDown");
    await expectGone(page);
    await scrollWith(page, "ArrowUp");
    await expectShown(page);
    await followInBar(page, "Experience");
    await expect
      .poll(() =>
        page
          .locator("#experience")
          .evaluate((it) => Math.round(it.getBoundingClientRect().top)),
      )
      .toBe(24);
    await expectShown(page);
    await expectMarked(page, "Experience");

    await scrollWith(page, "PageDown");
    await expectGone(page);
  });

  test("stays available to screen readers while hidden, and returns on keyboard focus", async ({
    page,
  }) => {
    await page.goto("/");
    await expectShown(page);
    await scrollWith(page, "PageDown");
    await expectGone(page);
    expect(await namesOf(sectionLinks(page))).toEqual([
      "Home",
      "Projects",
      "How I work",
      "Experience",
      "About",
      "Contact",
    ]);

    // Its last item is the page's last control: one step back from the start.
    await pressTab(page, "back");
    await expect(
      bottomBarOf(page).getByRole("link", { name: "Contact" }),
    ).toBeFocused();
    await expectShown(page);
    // The page itself hasn't moved to its end, where the bar always shows.
    const left = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight - scrollY,
    );
    expect(left).toBeGreaterThan(500);
  });

  test("Contact goes to the footer of the same page, with its heading in view", async ({
    page,
  }) => {
    await page.goto(caseStudy);
    await followInBar(page, "Contact");
    await expect(page).toHaveURL(`${caseStudy}#contact`);
    await expect(page.getByRole("contentinfo")).toBeFocused();
    await expect(page.getByRole("heading", { name: "Contact" })).toBeInViewport(
      { ratio: 1 },
    );
  });

  for (const { path } of pages) {
    test(`never covers the footer at the end of ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await scrollWith(page, "End");
      await expectShown(page);
      const bar = (await bottomBarOf(page).boundingBox())!;
      const last = page
        .getByRole("contentinfo")
        .getByRole("group", { name: "Theme" });
      await expect(last).toBeInViewport({ ratio: 1 });
      const { y, height } = (await last.boundingBox())!;
      expect(y + height).toBeLessThan(bar.y);
    });
  }

  for (const [width, bar, item] of [
    [320, 296, 47],
    [390, 366, 59],
    [820, 450, 73],
  ]) {
    test(`at ${width}px it is ${bar} × 60px, 12px above the window's end, with items of ${item} × 48px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      expect(await bottomBarOf(page).boundingBox()).toEqual({
        x: (width - bar) / 2,
        y: 844 - 12 - 60,
        width: bar,
        height: 60,
      });
      const boxes = await sectionLinks(page).evaluateAll((all) =>
        all.map((link) => link.getBoundingClientRect()),
      );
      expect(boxes).toHaveLength(6);
      for (const { width, height } of boxes) {
        expect(Math.round(width)).toBe(item);
        expect(height).toBe(48);
      }
    });
  }

  for (const [colorScheme, block] of [
    ["light", "rgb(96, 16, 26)"], // #60101A
    ["dark", "rgb(132, 21, 36)"], // #841524
  ] as const) {
    test(`pressing an item shows the accent block in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      const item = bottomBarOf(page).getByRole("link", { name: "About" });
      await item.hover();
      await expect(item).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await page.mouse.down();
      await expect(item).toHaveCSS("background-color", block);
    });
  }

  test("leaves the room a phone asks for, such as an iPhone's home indicator", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium can imitate it.");
    await page.goto("/");
    // Without this, an iPhone never says how much room it needs.
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      "content",
      /viewport-fit=cover/,
    );
    const devTools = await page.context().newCDPSession(page);
    await devTools.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { bottom: 34 },
    });
    await expect
      .poll(async () => (await bottomBarOf(page).boundingBox())!.y)
      .toBe(844 - 34 - 12 - 60);
  });
});
