import { expect, test, type Locator, type Page } from "@playwright/test";
import { pages } from "./pages";
import { expectTitlesInPlace, readPartTitles } from "./partTitles";
import { expectNoSidewaysScroll, phone, smallPhone } from "./steps";

// Every page with the browser's own text size at 200%. Only Chromium lets a
// test change that setting, so Safari is checked by hand.

const widths = [320, 390, 768, 1024, 1280];

/** Each page's rows of pictures, and the arrows they get from 640px. */
const screenRow = (row: string) => ({
  row,
  arrows: [`Previous screen: ${row}`, `Next screen: ${row}`],
});
const rowsWithArrows: Record<string, { row: string; arrows: string[] }[]> = {
  "/": [{ row: "Projects", arrows: ["Previous project", "Next project"] }],
  "/projects/ai-content-generator": [
    screenRow("Client side"),
    screenRow("Developer side"),
    screenRow("AI step"),
  ],
};

/**
 * Doubles the text size in the browser's settings, from 16px to 32px. Making
 * the page's root bigger instead would leave the layout's breakpoints where
 * they are, because those follow the browser's setting.
 */
async function doubleBrowserText(page: Page) {
  const browser = await page.context().newCDPSession(page);
  await browser.send("Page.setFontSizes", {
    fontSizes: { standard: 32, fixed: 26 },
  });
}

/**
 * The visible words that are cut off: past the window's edge, or past the edge
 * of a box that hides what sticks out. What a visitor can scroll to is fine.
 */
function cutOffText(page: Page) {
  return page.evaluate(() => {
    const isCutOff = (text: Text) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      const words = range.getBoundingClientRect();
      // Half a pixel of rounding is not a cut.
      const sticksOut = {
        x: (left: number, right: number) =>
          words.left < left - 0.5 || words.right > right + 0.5,
        y: (top: number, bottom: number) =>
          words.top < top - 0.5 || words.bottom > bottom + 0.5,
      };
      // Set once a box around the words scrolls that way.
      const scrolls = { x: false, y: false };
      let isFixed = false;

      for (let box = text.parentElement; box; box = box.parentElement) {
        if (box === document.body) break;
        const style = getComputedStyle(box);
        const edges = box.getBoundingClientRect();
        // Words for screen readers only sit in a box of one pixel.
        if (edges.width <= 1 && edges.height <= 1) return false;
        for (const [way, overflow, start, end] of [
          ["x", style.overflowX, edges.left, edges.right],
          ["y", style.overflowY, edges.top, edges.bottom],
        ] as const) {
          if (scrolls[way] || overflow === "visible") continue;
          if (overflow === "auto" || overflow === "scroll") scrolls[way] = true;
          else if (sticksOut[way](start, end)) return true;
        }
        if (style.position === "fixed") {
          isFixed = true;
          break;
        }
      }
      if (!scrolls.x && sticksOut.x(0, document.documentElement.clientWidth)) {
        return true;
      }
      // The page scrolls down, but a fixed part doesn't move with it. The skip
      // link waits above the window, so only the bottom edge counts.
      return isFixed && !scrolls.y && sticksOut.y(-Infinity, innerHeight);
    };

    const cutOff: string[] = [];
    const texts = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      const words = text.data.trim();
      if (!words || !text.parentElement!.checkVisibility()) continue;
      if (getComputedStyle(text.parentElement!).visibility !== "visible") {
        continue;
      }
      if (isCutOff(text)) cutOff.push(words);
    }
    return cutOff;
  });
}

/** Everything in `place` that a visitor can see and the keyboard can focus. */
function visibleControls(place: Locator) {
  const kinds =
    "a[href], button, input, select, textarea, summary, audio[controls], video[controls], [tabindex]";
  return place
    .locator(`:is(${kinds}):not(:disabled, [tabindex^="-"])`)
    .filter({ visible: true });
}

/** What each control is called. A form input has no text of its own, only a label. */
function namesOf(controls: Locator) {
  return controls.evaluateAll((all) =>
    all.map((control) => {
      const labels = (control as HTMLInputElement).labels ?? [];
      return (
        control.getAttribute("aria-label") ||
        [...labels].map((label) => label.textContent).join(" ") ||
        control.textContent
      );
    }),
  );
}

/** All the `expected` controls show, and each can be focused, scrolled to whole, and reached with the mouse. */
async function expectControlsReachable(place: Locator, expected: string[]) {
  const controls = visibleControls(place);
  expect(await namesOf(controls)).toEqual(expected);
  for (const [i, name] of expected.entries()) {
    const control = controls.nth(i);
    // The skip link shows only while it has focus.
    await control.focus();
    await expect(control, `"${name}" takes focus`).toBeFocused();
    // A trial scrolls to the control and checks that the mouse lands on it and
    // not on something over it, but does nothing there. It is a hover, because
    // a click refuses the pale arrow, which is aria-disabled but takes focus.
    await expect(
      control.hover({ trial: true, timeout: 5000 }),
      `the mouse lands on "${name}"`,
    ).resolves.toBeUndefined();
    // A row of pictures can be taller than a small window at this text size.
    // The most it can do is fill the window. Anything else has to show whole.
    const most = await control.evaluate((element) =>
      element.matches("ul, [role=group]")
        ? Math.min(1, innerHeight / element.getBoundingClientRect().height)
        : 1,
    );
    // Not all: the browser scrolls to whole pixels, so up to half a pixel is lost.
    await expect(control, `"${name}" shows whole`).toBeInViewport({
      ratio: 0.97 * most,
    });
  }
}

/** What a phone shows at the normal text size: large text must not lose any of it. */
async function controlsAtNormalSize(page: Page, path: string) {
  await page.setViewportSize(phone);
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const controls = await namesOf(visibleControls(page.locator("body")));
  expect(controls).toContain("Home"); // the bottom bar's too
  return controls;
}

test.describe("with the browser's text at 200%", () => {
  test.skip(
    () => test.info().project.name !== "chromium-desktop",
    "Once is enough, and only Chromium has the setting.",
  );

  for (const { path } of pages) {
    for (const width of widths) {
      test(`${path} at ${width}px doesn't scroll sideways, cut off text or lose a control`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        const expected = await controlsAtNormalSize(page, path);

        await doubleBrowserText(page);
        await page.setViewportSize({ width, height: smallPhone.height });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));

        // The breakpoints follow the setting: 1em is 32px to them, not 16px.
        expect(
          await page.evaluate(
            (ems) => matchMedia(`(width: ${ems}em)`).matches,
            width / 32,
          ),
          "the browser's own text size is 200%",
        ).toBe(true);

        // At 1280px the text leaves room for the layout from 640px, where a
        // row of pictures has arrows, just before it. Phones have none.
        if (width === 1280) {
          for (const { row, arrows } of rowsWithArrows[path] ?? []) {
            expected.splice(expected.indexOf(row), 0, ...arrows);
          }
        }

        await expectNoSidewaysScroll(page);
        expect(await cutOffText(page)).toEqual([]);
        // The sidebar needs 2048px at this text size, so every width here has
        // the bottom bar.
        await expectControlsReachable(page.locator("body"), expected);
      });
    }
  }

  // At this text size 820px gets the phone layout, where titles scroll away.
  for (const { width, holdsAt } of [
    { width: 820, holdsAt: null },
    { width: 1280, holdsAt: 80 }, // 2.5rem
  ]) {
    test(`the case study's part titles never cover a picture at ${width}px`, async ({
      page,
    }) => {
      await doubleBrowserText(page);
      await page.setViewportSize({ width, height: 500 });
      await page.goto("/projects/ai-content-generator");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: "Summary" }),
      ).toHaveCSS("font-size", "40px");
      const titles = await readPartTitles(page, holdsAt);
      expectTitlesInPlace(titles, holdsAt !== null);
      const closest = titles.flatMap(({ closest }) => closest ?? []);
      expect(closest).toHaveLength(3); // the video, and the two parts with pictures
      for (const space of closest) expect(space).toBeGreaterThanOrEqual(56);
    });
  }

  test("a tool's name stays on one line at 320px", async ({ page }) => {
    await doubleBrowserText(page);
    await page.setViewportSize(smallPhone);
    await page.goto("/projects/ai-content-generator");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const heightOf = async (name: string) => {
      const item = page.getByRole("listitem").filter({ hasText: name });
      await expect(item).toHaveCSS("font-size", "32px");
      return (await item.boundingBox())!.height;
    };
    expect(await heightOf("Gemini 2.5 Flash")).toBe(await heightOf("HTML"));
  });

  // With a mouse, Previous and Next always show. Of the touch screens, only the
  // phones do without: the swipe track is there instead.
  for (const { width, hasTouch, buttons } of [
    ...widths.map((width) => ({
      width,
      hasTouch: false,
      buttons: ["Previous", "Next", "Close"],
    })),
    { width: 320, hasTouch: true, buttons: ["Close", "All screens"] },
    { width: 390, hasTouch: true, buttons: ["Close", "All screens"] },
    {
      width: 768,
      hasTouch: true,
      buttons: ["Previous", "Next", "Close", "All screens"],
    },
  ]) {
    test(`the open viewer at ${width}px${hasTouch ? " on a touch screen" : ""} doesn't cut off text or lose a control`, async ({
      browser,
      baseURL,
    }) => {
      const page = await browser.newPage({
        baseURL,
        hasTouch,
        isMobile: hasTouch,
      });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await doubleBrowserText(page);
      await page.setViewportSize({ width, height: smallPhone.height });
      await page.goto("/projects/ai-content-generator");
      // The longest line under a title.
      await page
        .getByRole("button", { name: "View: Template library" })
        .click();
      const viewer = page.getByRole("dialog", { name: "Template library" });
      await expect(viewer).toBeVisible();
      await expect(viewer.getByText("8 of 11")).toHaveCSS(
        "font-size",
        "25.6px",
      );

      expect(await cutOffText(page)).toEqual([]);
      await expectControlsReachable(viewer, buttons);
      // The picture starts under the words and the buttons, never over them.
      const picture = (await viewer.getByRole("img").boundingBox())!;
      for (const part of [
        ...(await viewer.getByRole("button").all()),
        ...(await viewer.getByRole("paragraph").all()),
      ]) {
        const { y, height } = (await part.boundingBox())!;
        expect(y + height).toBeLessThanOrEqual(picture.y + 0.5);
      }
      await page.close();
    });
  }
});
