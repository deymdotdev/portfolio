import { expect, test, type Page } from "@playwright/test";
import { sections } from "../src/content/site";
import { pressTab } from "./focusFrame";
import { pages } from "./pages";
import { pixels, type Box } from "./pixels";
import {
  bottomBarOf,
  followSectionLink,
  linkNames,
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
  return linkNames(sectionLinks(page).and(page.locator("[aria-current=true]")));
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

/** How far down the window a section's top is, from 0 to 1. */
function topOf(page: Page, id: string) {
  return page
    .locator(`#${id}`)
    .evaluate((it) => it.getBoundingClientRect().top / innerHeight);
}

/**
 * Goes to where the section's top is just under the line at 40% of the window.
 * By script, because the page is long: the last steps over the line are by hand.
 */
async function goToJustBefore(page: Page, id: string) {
  await page.locator(`#${id}`).evaluate((it) => {
    const { top } = it.getBoundingClientRect();
    scrollBy({ top: top - innerHeight * 0.4 - 10, behavior: "instant" });
  });
  expect(await topOf(page, id)).toBeGreaterThan(0.4);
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
        // In the sidebar's window the page ends before About gets to the line.
        if (name === "sidebar" && id === "about") break;
        await goToJustBefore(page, id);
        await expectMarked(page, ...before);
        await scrollWith(page, "ArrowDown");
        expect(await topOf(page, id)).toBeLessThan(0.4);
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

for (const [name, x, y] of [
  // Where the mark is, from the middle of an item's left edge.
  ["sidebar", () => -12, () => 0],
  // On the bar's bottom line, 3px below the item.
  ["bottom bar", (box: Box) => box.width / 2, (box: Box) => box.height / 2 + 3],
] as const) {
  test(`the ${name} shows an ink mark at the current item only`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await followSectionLink(page, name, "/", "How I work");
    await expectMarked(page, "How I work");
    const withInk: string[] = [];
    for (const link of await sectionLinks(page).all()) {
      const box = (await link.boundingBox())!;
      const { data } = await pixels(page, {
        x: Math.round(box.x + x(box)),
        y: Math.round(box.y + box.height / 2 + y(box)) - 1,
        width: 1,
        height: 2,
      });
      // Ink is #1C1A18. The faint lines there are #B5AFA5.
      const isInk = Array.from(
        { length: data.length / 4 },
        (_, i) => data[i * 4] < 0x50,
      ).some(Boolean);
      if (isInk) withInk.push(...(await linkNames(link)));
    }
    expect(withInk).toEqual(["How I work"]);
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

  test("hides on scroll down, returns on a clear scroll up, and shows at the page's end", async ({
    page,
  }) => {
    await page.goto("/");
    await expectShown(page);
    await scrollWith(page, "PageDown");
    await scrollWith(page, "PageDown");
    await expectGone(page);
    await scrollWith(page, "PageUp");
    // Not at the top, where it always shows.
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expectShown(page);
    await scrollWith(page, "PageDown");
    await expectGone(page);
    await scrollWith(page, "End");
    await expectShown(page);
  });

  test("stays away on a small scroll up, until 220px in all", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "Playwright can't turn a wheel in mobile Safari.",
    );
    await page.goto("/");
    await expectShown(page);
    await page.mouse.move(200, 400);
    /** Turns the wheel, and waits until the page has moved that far. */
    const turnWheel = async (distance: number) => {
      const from = await page.evaluate(() => scrollY);
      await page.mouse.wheel(0, distance);
      await expect
        .poll(() => page.evaluate(() => Math.round(scrollY)))
        .toBe(Math.round(from + distance));
    };
    await turnWheel(500);
    await expectGone(page);
    await turnWheel(-110);
    await turnWheel(5);
    await turnWheel(-110);
    // 215px up in all. Two frames, for a bar that would come back too early.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await expectGone(page);
    await turnWheel(-5);
    await expectShown(page);
  });

  test("slides for 320ms, slowly at first when it leaves and settling when it returns", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expectShown(page);
    /**
     * Presses a scroll key and follows the slide it starts, frame by frame: the
     * share of its time that has passed, and how far below its place the bar is.
     */
    const slideAfter = async (key: string) => {
      // The recorder is in place before the key is pressed.
      const recorder = await bottomBarOf(page).evaluateHandle((bar) => {
        const frames: { time: number; below: number }[] = [];
        const done = new Promise<{ duration: number; frames: typeof frames }>(
          (resolve) =>
            bar.addEventListener(
              "transitionrun",
              () => {
                const [slide] = bar.getAnimations();
                const duration = Number(slide.effect!.getTiming().duration);
                const note = () => {
                  if (slide.playState !== "running") {
                    return resolve({ duration, frames });
                  }
                  const { bottom } = bar.getBoundingClientRect();
                  frames.push({
                    time: Number(slide.currentTime) / duration,
                    below: bottom - (innerHeight - 12),
                  });
                  requestAnimationFrame(note);
                };
                requestAnimationFrame(note);
              },
              { once: true },
            ),
        );
        return { done };
      });
      await page.keyboard.press(key);
      return recorder.evaluate(({ done }) => done);
    };
    // All the way is 88px: its own 52px, the 12px under it and 24px of shadow.
    // `even` is where a slide at one speed would be: both slides stay above it.
    for (const [key, even, expectEnd] of [
      ["PageDown", (time: number) => 88 * time, expectGone],
      ["End", (time: number) => 88 * (1 - time), expectShown],
    ] as const) {
      const { duration, frames } = await slideAfter(key);
      expect(duration).toBe(320);
      const onTheWay = frames.filter(({ time }) => time > 0.1 && time < 0.9);
      expect(onTheWay).not.toHaveLength(0);
      for (const { time, below } of onTheWay) {
        expect(below).toBeGreaterThan(0);
        expect(below).toBeLessThan(even(time));
      }
      await expectEnd(page);
    }

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(bottomBarOf(page)).toHaveCSS("transition-duration", "0s");
  });

  test("hides and returns for a wheel or a finger too", async ({
    page,
    browserName,
    hasTouch,
  }) => {
    test.skip(
      browserName !== "chromium",
      "Playwright can't turn a wheel or swipe in mobile Safari.",
    );
    await page.goto("/");
    await expectShown(page);
    const devTools = await page.context().newCDPSession(page);
    /** Moves the page by hand: a finger on a touch screen, a wheel elsewhere. */
    const move = async (distance: number) => {
      if (!hasTouch) return page.mouse.wheel(0, distance);
      const touch = (
        type: "touchStart" | "touchMove" | "touchEnd",
        y?: number,
      ) =>
        devTools.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: y === undefined ? [] : [{ x: 200, y }],
        });
      await touch("touchStart", 400);
      for (let step = 1; step <= 10; step++) {
        await touch("touchMove", 400 - (distance * step) / 10);
      }
      await touch("touchEnd");
    };
    await page.mouse.move(200, 400);
    await move(300);
    await expectGone(page);
    await move(-250);
    await expectShown(page);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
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
    await scrollWith(page, "PageUp");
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
    expect(await linkNames(sectionLinks(page))).toEqual([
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
    test(`at ${width}px it is ${bar} × 52px, 12px above the window's end, with items of ${item} × 44px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      expect(await bottomBarOf(page).boundingBox()).toEqual({
        x: (width - bar) / 2,
        y: 844 - 12 - 52,
        width: bar,
        height: 52,
      });
      const boxes = await sectionLinks(page).evaluateAll((all) =>
        all.map((link) => link.getBoundingClientRect()),
      );
      expect(boxes).toHaveLength(6);
      for (const { width, height } of boxes) {
        expect(Math.round(width)).toBe(item);
        expect(height).toBe(44);
      }
    });
  }

  for (const [colorScheme, accent] of [
    ["light", "rgb(96, 16, 26)"], // #60101A
    ["dark", "rgb(217, 37, 61)"], // #D9253D
  ] as const) {
    test(`pressing an item turns its icon accent, with nothing behind it, in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      const item = bottomBarOf(page).getByRole("link", { name: "About" });
      const icon = item.locator("path");
      await item.hover();
      await expect(icon).not.toHaveCSS("fill", accent);
      await page.mouse.down();
      await expect(icon).toHaveCSS("fill", accent);
      await expect(item).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      // The phone's own highlight.
      await expect(item).toHaveCSS(
        "-webkit-tap-highlight-color",
        "rgba(0, 0, 0, 0)",
      );
    });
  }

  for (const width of [320, 375, 390, 820]) {
    test(`its icons are on whole pixels at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      await expectShown(page);
      const places = await bottomBarOf(page)
        .locator("svg")
        .evaluateAll((all) =>
          all.flatMap((icon) => {
            const { x, y } = icon.getBoundingClientRect();
            return [x, y];
          }),
        );
      expect(places).toHaveLength(12);
      expect(places).toEqual(places.map(Math.round));
    });
  }

  test("on a tablet, a tap on About marks About until the visitor scrolls by hand", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/");
    await followInBar(page, "About");
    // The page ends before About gets to the top, which would mark Contact.
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollHeight - innerHeight - scrollY,
        ),
      )
      .toBeLessThan(2);
    await expectMarked(page, "About");
    // A press that scrolls nothing isn't a scroll.
    await page.getByRole("heading", { name: "Current stack" }).click();
    await expectMarked(page, "About");

    await scrollWith(page, "ArrowUp");
    await scrollWith(page, "End");
    await expectMarked(page, "Contact");
  });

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
      .toBe(844 - 34 - 12 - 52);
  });
});
