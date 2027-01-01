import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  countLinePixels,
  expectFocusFrameRoundPictureOnly,
  focusColors,
  focusFrameSides,
  isNear,
  onAllSides,
  pressTab,
} from "./focusFrame";
import { pageColors } from "./pages";
import { pixels } from "./pixels";
import { allScreens } from "./screens";
import { desktop, phone, waitUntilStill, scrollY } from "./steps";

// The viewer: one of the case study's screens, large, over the page.

const path = "/projects/ai-content-generator";
const count = allScreens.length;

/** The button that lies over a small picture and its words. */
function pictureButton(page: Page, title: string) {
  return page.getByRole("button", { name: `View: ${title}`, exact: true });
}

function viewer(page: Page) {
  return page.getByRole("dialog");
}

function viewerButton(page: Page, name: "Previous" | "Next" | "Close") {
  return viewer(page).getByRole("button", { name, exact: true });
}

/** The viewer shows this screen, counted from 1: its words, its place and its picture. */
async function expectShows(page: Page, place: number) {
  const { file, title, line, alt } = allScreens[place - 1];
  const open = page.getByRole("dialog", { name: title, exact: true });
  await expect(open).toBeVisible();
  await expect(open.getByRole("paragraph")).toHaveText([
    title,
    line,
    `${place} of 11`,
  ]);
  await expect(open.getByRole("img")).toHaveAccessibleName(alt);
  const version = isPhoneWide(page) ? "phone" : "wide";
  await expect(open.getByRole("img")).toHaveAttribute(
    "src",
    `/screens/${file}-${version}.webp`,
  );
}

/** Below 640px the viewer has the narrow layout, with the phone's version of a screen. */
function isPhoneWide(page: Page) {
  return page.viewportSize()!.width < 640;
}

/** Whether this project's browser has a touch screen, and no mouse. */
function isTouch() {
  return !!test.info().project.use.hasTouch;
}

/** Whether this picture shows that it has keyboard focus: "View", and the focus frame's lines. */
async function expectFocusShown(button: Locator, isShown: boolean) {
  const label = button.getByText("View", { exact: true });
  await expect(label).toBeVisible({ visible: isShown });
  const lines = () =>
    button.evaluate((it) => getComputedStyle(it, "::before").content);
  // An empty text draws the lines; without any, there is nothing to draw on.
  await expect.poll(lines).toBe(isShown ? '""' : "none");
}

/**
 * A finger that drags across the viewer, `distance` px to the right, stops and
 * lifts. Only Chromium can imitate one. Drag past half the window, or the track
 * slides back.
 *
 * It stops first because a flick depends on speed, which a busy computer
 * changes: now and then Chromium lets one run on past a screen.
 *
 * `whileHeld` runs after it has stopped, before it lifts.
 */
async function swipe(
  page: Page,
  distance: number,
  whileHeld?: () => Promise<void>,
) {
  const devTools = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  const start = (width - distance) / 2;
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    devTools.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: height / 2 }],
    });
  await touch("touchStart", start);
  for (let step = 1; step <= 8; step++) {
    await touch("touchMove", start + (distance * step) / 8);
  }
  await page.waitForTimeout(150); // the finger rests, so that no speed is left
  await whileHeld?.();
  await touch("touchEnd");
  await devTools.detach();
  await waitUntilStill(page, track(page));
}

/** The screens side by side on a touch screen. */
function track(page: Page) {
  return viewer(page).getByRole("group", { name: "All screens" });
}

test.describe("the viewer", () => {
  test("a click opens the picture, and Previous and Next go through all 11 and stop at the ends", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize(desktop);
    await page.goto(path);
    expect(count).toBe(11);
    await pictureButton(page, "Set as reference").click();
    await expectShows(page, 4);
    const previous = viewerButton(page, "Previous");
    const next = viewerButton(page, "Next");
    // Pale, as the projects row's arrows are at their end of the row.
    const [ink, pale] = ["rgb(28, 26, 24)", "rgb(181, 175, 165)"];

    for (const place of [5, 6, 7, 8, 9, 10, 11]) {
      await expect(next).toBeEnabled();
      await next.click();
      await expectShows(page, place);
    }
    await expect(next).toBeDisabled();
    await expect(next).toHaveCSS("color", pale);
    await expect(previous).toHaveCSS("color", ink);
    // It keeps the visitor's place: a key on it does nothing, and Previous is
    // one step back.
    await next.press("Enter");
    await expectShows(page, 11);
    await expect(next).toBeFocused();
    await pressTab(page, "back");
    await expect(previous).toBeFocused();

    for (const place of [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) {
      await page.keyboard.press("Enter");
      await expectShows(page, place);
    }
    await expect(previous).toBeDisabled();
    await expect(previous).toBeFocused();
    await expect(previous).toHaveCSS("color", pale);
    await page.keyboard.press("Enter");
    await expectShows(page, 1);
    await expect(next).toBeEnabled();
  });

  test("Tab reaches a screen, Enter opens it, and the arrow keys stop at the ends, also after a click on the picture", async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const button = pictureButton(page, "Design feel");
    const isReached = () =>
      button.evaluate((it) => it === document.activeElement);
    // From the top of the page, past every link and button before it.
    for (let i = 0; i < 40 && !(await isReached()); i++) await pressTab(page);
    await expect(button).toBeFocused();
    await expectFocusShown(button, true);
    await page.keyboard.press("Enter");
    await expectShows(page, 2);
    await page.keyboard.press("ArrowLeft");
    await expectShows(page, 1);
    // One more key than there are screens: it does nothing at the end, and the
    // next one the other way works at once.
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowRight");
    await expectShows(page, 2);
    await viewer(page).getByRole("img").click();
    for (const place of [3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      await page.keyboard.press("ArrowRight");
      await expectShows(page, place);
    }
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await expectShows(page, 10);
  });

  for (const [way, isKeyboard, close] of [
    ["Escape", true, (page: Page) => page.keyboard.press("Escape")],
    ["Close", false, (page: Page) => viewerButton(page, "Close").click()],
    [
      "a click beside the picture",
      false,
      async (page: Page) => {
        const { x, y, height } = (await viewer(page)
          .getByRole("img")
          .boundingBox())!;
        await page.mouse.click(x - 10, y + height / 2);
      },
    ],
    [
      "a click in the empty space above the picture",
      false,
      async (page: Page) => {
        const { y } = (await viewer(page).getByRole("img").boundingBox())!;
        await page.mouse.click(page.viewportSize()!.width / 2, y - 4);
      },
    ],
  ] as const) {
    test(`${way} closes it, with the page at the same place and focus on the picture that opened it`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const opener = pictureButton(page, "Client requests");
      await opener.scrollIntoViewIfNeeded();
      const before = await scrollY(page);
      expect(before).toBeGreaterThan(0);
      await opener.click();
      await expectShows(page, 5);
      // On to one in the next row, so closing has to know which one opened it.
      for (const place of [6, 7, 8, 9]) {
        await page.keyboard.press("ArrowRight");
        await expectShows(page, place);
      }

      await close(page);
      await expect(viewer(page)).toHaveCount(0);
      await expect(opener).toBeFocused();
      await waitUntilStill(page);
      expect(await scrollY(page)).toBe(before);

      // Its focus frame shows only for a visitor who uses the keyboard.
      await page.mouse.move(0, 0);
      await expectFocusShown(opener, isKeyboard);
    });
  }

  test("Escape, then Enter straight away, opens it again, and it stays open", async ({
    page,
  }) => {
    await page.goto(path);
    const opener = pictureButton(page, "AI draft");
    await opener.focus();
    // No waiting in between: a quick visitor is what this is about.
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Enter");
      await page.keyboard.press("Escape");
    }
    await page.keyboard.press("Enter");
    // The browser's own close event arrives a moment later, and it must not
    // close this one. That shows nowhere, so give it a few frames.
    await waitUntilStill(page);
    await expectShows(page, 9);
    await page.keyboard.press("Escape");
    await expect(viewer(page)).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("a drag that starts on a picture moves the row and opens nothing", async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.hasTouch, "a finger scrolls it itself");
    await page.setViewportSize({ width: 700, height: 900 });
    await page.goto(path);
    const button = pictureButton(page, "Client form");
    await button.scrollIntoViewIfNeeded();
    const { x, y } = (await button.boundingBox())!;
    const row = page.getByRole("list", { name: "Client side" });
    await page.mouse.move(x + 280, y + 60);
    await page.mouse.down();
    await page.mouse.move(x + 40, y + 60, { steps: 10 });
    await page.mouse.up();
    await waitUntilStill(page, row);
    expect(await row.evaluate((it) => it.scrollLeft)).toBeGreaterThan(0);
    await expect(viewer(page)).toHaveCount(0);
  });

  test("selecting the words with the mouse doesn't close it", async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.hasTouch, "it needs a mouse");
    await page.goto(path);
    await pictureButton(page, "Client form").click();
    const { line } = allScreens[0];
    const { x, y, width, height } = (await viewer(page)
      .getByText(line, { exact: true })
      .boundingBox())!;
    await page.mouse.move(x + 4, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width + 60, y + height / 2, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => String(getSelection()))).toContain(
      "details come first.",
    );
    await expectShows(page, 1);
  });

  for (const [way, open] of [
    ["a click", (button: Locator) => button.click()],
    ["Enter", (button: Locator) => button.press("Enter")],
  ] as const) {
    test(`after ${way} the viewer itself has focus, and no focus frame shows until Tab`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto(path);
      await open(pictureButton(page, "Client form"));
      await expect(viewer(page)).toBeFocused();
      await expect(viewer(page)).toHaveCSS("outline-style", "none");
      const isLine = isNear(focusColors.light);
      const close = viewerButton(page, "Close");
      const none = { top: false, bottom: false, left: false, right: false };
      expect(await focusFrameSides(page, close, isLine)).toEqual(none);

      // On a phone the first two are out of sight, so Tab passes them by.
      const stops = isPhoneWide(page)
        ? (["Close"] as const)
        : (["Previous", "Next", "Close"] as const);
      for (const name of stops) {
        await pressTab(page);
        await expect(viewerButton(page, name)).toBeFocused();
        expect(
          await focusFrameSides(page, viewerButton(page, name), isLine),
          `the focus frame round ${name}`,
        ).toEqual(onAllSides);
      }
      if (isPhoneWide(page)) {
        await pressTab(page);
        await expect(track(page)).toBeFocused();
        await expect(track(page)).toHaveCSS(
          "outline",
          "2px solid rgb(96, 16, 26)",
        );
      }
    });
  }

  test("Escape closes it straight after a click opened it", async ({
    page,
  }) => {
    await page.goto(path);
    await pictureButton(page, "Client form").click();
    await expectShows(page, 1);
    await page.keyboard.press("Escape");
    await expect(viewer(page)).toHaveCount(0);
  });

  test("beside a scrollbar that takes up room, as on Windows, the page doesn't shift and the screen stays centred", async ({
    playwright,
    baseURL,
  }) => {
    test.skip(
      test.info().project.name !== "chromium-desktop",
      "Once is enough, and only Chromium can show one.",
    );
    // Playwright hides scrollbars unless its own flag for that is left out.
    const browser = await playwright.chromium.launch({
      ignoreDefaultArgs: ["--hide-scrollbars"],
    });
    try {
      // So tall that the width limits the screen's size.
      const viewport = { width: 1280, height: 1000 };
      const page = await browser.newPage({
        baseURL,
        viewport,
        colorScheme: "light",
      });
      await page.goto(path);
      const main = page.getByRole("main");
      const before = await main.boundingBox();
      const room = await page.evaluate(
        () => innerWidth - document.documentElement.clientWidth,
      );
      expect(room, "the scrollbar takes up room").toBeGreaterThan(5);
      await pictureButton(page, "Client form").click();
      await expectShows(page, 1);
      expect(await page.locator("main").boundingBox()).toMatchObject({
        x: before!.x,
        width: before!.width,
      });
      const { x, width } = (await viewer(page).getByRole("img").boundingBox())!;
      expect(x).toBeCloseTo(24, 0);
      expect(1280 - room - (x + width)).toBeCloseTo(24, 0);

      // The scrollbar's strip has the viewer's color, not the lighter page's.
      const strip = { x: 1280 - room + 2, y: 500, width: room - 4, height: 20 };
      const { data } = await pixels(page, strip);
      for (let at = 0; at < data.length; at += 4) {
        [0xd8, 0xd6, 0xd2].forEach((value, channel) =>
          expect(Math.abs(data[at + channel] - value)).toBeLessThanOrEqual(5),
        );
      }
    } finally {
      await browser.close();
    }
  });

  for (const [viewport, version] of [
    [desktop, "wide"],
    [phone, "phone"],
  ] as const) {
    test(`at ${viewport.width}px large screens load only when they are needed`, async ({
      page,
    }) => {
      const requested: string[] = [];
      page.on("request", (request) => {
        const file = request.url().match(/\/screens\/(.*)\.webp$/)?.[1];
        if (file && !file.endsWith("-small")) requested.push(file);
      });
      // A touch screen also loads the ones next to it, ready for a swipe.
      const opened = isTouch()
        ? ["02-design-feel", "03-template-hub", "04-set-as-reference"]
        : ["03-template-hub"];
      const next = isTouch() ? "05-client-requests" : "04-set-as-reference";
      await page.setViewportSize(viewport);
      await page.goto(path);
      const button = pictureButton(page, "Template hub");
      await button.scrollIntoViewIfNeeded();
      await page.waitForLoadState("networkidle");
      expect(requested).toEqual([]);

      const picture = viewer(page).getByRole("img");
      const loadedWidth = () =>
        picture.evaluate((image) => (image as HTMLImageElement).naturalWidth);
      await button.click();
      await expect.poll(loadedWidth).toBeGreaterThan(0);
      await page.waitForLoadState("networkidle");
      expect([...requested].sort()).toEqual(
        opened.map((file) => `${file}-${version}`),
      );
      await page.keyboard.press("ArrowRight");
      await expectShows(page, 4);
      await expect.poll(loadedWidth).toBeGreaterThan(0);
      await page.waitForLoadState("networkidle");
      expect(new Set(requested)).toEqual(
        new Set([...opened, next].map((file) => `${file}-${version}`)),
      );
    });
  }

  // On a computer, from ticket #41. On a phone, 390:844 in all the space under
  // the words, with 12px left below.
  for (const { viewport, box } of [
    { viewport: desktop, box: { x: 85.3, y: 88, width: 1109.3, height: 624 } },
    { viewport: phone, box: { x: 21.5, y: 81, width: 347, height: 751 } },
  ]) {
    test(`every opened screen has the same size and place at ${viewport.width} × ${viewport.height}`, async ({
      page,
    }) => {
      test.skip(
        viewport === phone && !isTouch(),
        "With a mouse, Previous and Next take some of the room there.",
      );
      await page.setViewportSize(viewport);
      await page.goto(path);
      await pictureButton(page, "Client form").click();
      for (let place = 1; place <= count; place++) {
        await expectShows(page, place);
        const found = (await viewer(page).getByRole("img").boundingBox())!;
        for (const side of ["x", "y", "width", "height"] as const) {
          expect(
            Math.abs(found[side] - box[side]),
            `the ${side} of screen ${place}: ${found[side]}`,
          ).toBeLessThan(0.5);
        }
        await page.keyboard.press("ArrowRight");
      }
    });
  }

  for (const width of [320, phone.width]) {
    test(`at ${width}px the title, the count and Close share a row, and nothing moves from screen to screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: phone.height });
      await page.goto(path);
      await pictureButton(page, "Client form").click();
      const close = viewerButton(page, "Close");
      const boxOf = async (part: Locator) => (await part.boundingBox())!;
      const middle = ({ y, height }: { y: number; height: number }) =>
        y + height / 2;
      const first = await boxOf(viewer(page).getByRole("img"));
      for (let place = 1; place <= count; place++) {
        await expectShows(page, place);
        const [title, line, counter] = await Promise.all(
          (await viewer(page).getByRole("paragraph").all()).map(boxOf),
        );
        const button = await boxOf(close);
        const picture = await boxOf(viewer(page).getByRole("img"));
        expect(Math.abs(middle(title) - middle(button))).toBeLessThan(1);
        expect(Math.abs(middle(counter) - middle(button))).toBeLessThan(1);
        expect(title.x + title.width).toBeLessThan(counter.x);
        expect(counter.x + counter.width).toBeLessThanOrEqual(button.x + 0.5);
        expect(line.y).toBeGreaterThanOrEqual(title.y + title.height - 0.5);
        expect(picture.y).toBeGreaterThan(line.y + line.height);
        expect(picture, `the picture of screen ${place}`).toEqual(first);
        await page.keyboard.press("ArrowRight");
      }
      const { width: across, height: down } = await boxOf(close);
      expect([across, down], "the tap area of Close").toEqual([44, 44]);
      await expect(close).toHaveCSS("border-top-width", "0px");
    });
  }

  test("on a phone, Previous and Next are out of sight but work for a screen reader", async ({
    page,
  }) => {
    test.skip(!isTouch(), "They are in sight for a mouse.");
    await page.setViewportSize(phone);
    await page.goto(path);
    await pictureButton(page, "Client form").click();
    for (const [name, place] of [
      ["Previous", 1],
      ["Next", 2],
      ["Next", 3],
      ["Previous", 2],
    ] as const) {
      const button = viewerButton(page, name);
      // Out of sight: the box round them shows one pixel.
      const shown = await button.evaluate((it) => {
        const { width, height } = it.parentElement!.getBoundingClientRect();
        return [width, height, getComputedStyle(it.parentElement!).overflow];
      });
      expect(shown).toEqual([1, 1, "hidden"]);
      // A screen reader presses the control itself, not a place on the screen.
      await button.evaluate((it) => (it as HTMLButtonElement).click());
      await expectShows(page, place);
    }
  });

  for (const [who, width, hasFinger] of [
    ["a mouse in a narrow window", 320, false],
    ["a mouse in a narrow window", phone.width, false],
    ["a tablet", 768, true],
    ["a tablet", 1024, true],
  ] as const) {
    test(`with ${who} of ${width}px, Previous and Next are in sight, and nothing moves`, async ({
      page,
    }) => {
      test.skip(isTouch() !== hasFinger, `This is about ${who}.`);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await pictureButton(page, "Client form").click();
      const picture = viewer(page).getByRole("img");
      const next = viewerButton(page, "Next");
      const [pictureBox, nextBox] = [
        await picture.boundingBox(),
        await next.boundingBox(),
      ];
      expect([nextBox!.width, nextBox!.height]).toEqual([44, 44]);
      expect(nextBox!.y + nextBox!.height).toBeLessThan(pictureBox!.y);
      for (let place = 2; place <= count; place++) {
        await next.click();
        await expectShows(page, place);
        expect(await picture.boundingBox()).toEqual(pictureBox);
        expect(await next.boundingBox()).toEqual(nextBox);
        // The grey line never runs under the buttons.
        const line = (await viewer(page)
          .getByText(allScreens[place - 1].line)
          .boundingBox())!;
        const previous = (await viewerButton(page, "Previous").boundingBox())!;
        expect(line.x + line.width).toBeLessThanOrEqual(previous.x);
      }
      await viewerButton(page, "Previous").click();
      await expectShows(page, count - 1);
    });
  }

  test("a mouse gets no swipe track in a narrow window", async ({ page }) => {
    test.skip(isTouch(), "This is about a mouse.");
    await page.setViewportSize(phone);
    await page.goto(path);
    await pictureButton(page, "Client form").click();
    await expectShows(page, 1);
    await expect(track(page)).toHaveCount(0);
  });

  for (const [device, viewport] of [
    ["a phone", { width: 412, height: 839 }],
    ["a tablet", { width: 820, height: 1180 }],
    ["a tablet on its side", { width: 1180, height: 820 }],
  ] as const) {
    test.describe(`a swipe on ${device}`, () => {
      const far = Math.round(viewport.width * 0.7);
      test.beforeEach(async ({ page }) => {
        test.skip(
          test.info().project.name !== "chromium-phone",
          "Needs a finger, and only Chromium can imitate one.",
        );
        await page.setViewportSize(viewport);
        await page.goto(path);
        await pictureButton(page, "Design feel").tap();
        await expectShows(page, 2);
      });

      test("goes to the next and the previous screen, one at a time, and stops at the ends", async ({
        page,
      }) => {
        const still = (await viewer(page).getByRole("img").boundingBox())!;
        const expectSwipes = async (swipes: number[][]) => {
          for (const [distance, place] of swipes) {
            await swipe(page, distance);
            await expectShows(page, place);
            // Snapped: all of it shows, in the same place as the first one.
            const x = async () =>
              (await viewer(page).getByRole("img").boundingBox())!.x;
            await expect.poll(x, `screen ${place}`).toBeCloseTo(still.x, 0);
          }
        };
        await expectSwipes([
          [far, 1],
          [far, 1],
          [-far, 2],
          [-far, 3],
        ]);
        for (let place = 4; place <= 10; place++) {
          await page.keyboard.press("ArrowRight");
          await expectShows(page, place);
        }
        await expectSwipes([
          [-far, 11],
          [-far, 11],
          [far, 10],
        ]);
      });

      test("past the end it gives way a little and springs back, and the next swipe works at once", async ({
        page,
      }) => {
        await page.keyboard.press("ArrowLeft");
        await expectShows(page, 1);
        const left = () =>
          track(page).evaluate((it) => it.getBoundingClientRect().x);
        expect(await left()).toBe(0);
        await swipe(page, far, async () => {
          expect(await left()).toBe(48);
        });
        // No waiting for it to be back: a quick visitor swipes on.
        await swipe(page, -far);
        await expectShows(page, 2);
        await expect.poll(left).toBe(0);
      });

      test("past the end nothing moves with reduced motion", async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.keyboard.press("ArrowLeft");
        await expectShows(page, 1);
        await swipe(page, far, async () => {
          const { x } = (await track(page).boundingBox())!;
          expect(x).toBe(0);
        });
        await swipe(page, -far);
        await expectShows(page, 2);
      });

      test("doesn’t turn the screen while the visitor has zoomed in", async ({
        page,
      }) => {
        const devTools = await page.context().newCDPSession(page);
        await devTools.send("Emulation.setPageScaleFactor", {
          pageScaleFactor: 2,
        });
        await expect
          .poll(() => page.evaluate(() => visualViewport!.scale))
          .toBe(2);
        await expect(track(page)).toHaveCSS("overflow-x", "hidden");
        await swipe(page, -far);
        await expectShows(page, 2);
      });
    });
  }

  // A tablet's window is often not a whole number of pixels wide. The viewer
  // once got stuck there.
  test("swipes go on to the end in a window that is 819.4px wide", async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== "chromium-phone",
      "Needs a finger, and only Chromium can imitate one.",
    );
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(path);
    await pictureButton(page, "Suggested sections").tap();
    // A test can't ask for such a window, so the viewer itself is made that wide.
    await viewer(page).evaluate((it) => (it.style.width = "819.4px"));
    for (const [distance, place] of [
      [-600, 11],
      [-600, 11],
      [600, 10],
      [600, 9],
      [-600, 10],
    ]) {
      await swipe(page, distance);
      await expectShows(page, place);
    }
  });

  // Safari's test engine has no finger to imitate, so here a script scrolls the
  // track and makes up the touches. That leaves out the swipe, its snapping, and
  // whether Safari's own bounce is off on a real iPhone.
  test("on a touch screen the track says which screen shows, and bounces past its end", async ({
    page,
  }) => {
    test.skip(!isTouch(), "Only a touch screen has the track.");
    await page.setViewportSize(phone);
    await page.goto(path);
    await pictureButton(page, "Draft history").click();
    await expectShows(page, 11);
    const touch = (type: string, x: number) =>
      track(page).evaluate(
        (it, { type, x }) => {
          const touches = [{ clientX: x, clientY: 400 }];
          it.dispatchEvent(Object.assign(new Event(type), { touches }));
        },
        { type, x },
      );
    const left = () =>
      track(page).evaluate((it) => it.getBoundingClientRect().x);
    await touch("touchstart", 300);
    await touch("touchmove", 200);
    expect(await left()).toBe(-30);
    await touch("touchend", 200);
    await expect.poll(left).toBe(0);
    await expect(track(page)).toHaveCSS("overscroll-behavior-x", "none");

    for (const place of [10, 9]) {
      await track(page).evaluate(
        (it, left) => it.scrollBy({ left, behavior: "instant" }),
        -phone.width,
      );
      await expectShows(page, place);
    }
  });

  test("on a phone, the opened screen stays clear of the home bar", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium can imitate it.");
    await page.setViewportSize(phone);
    await page.goto(path);
    const devTools = await page.context().newCDPSession(page);
    await devTools.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { bottom: 34 },
    });
    await pictureButton(page, "Client form").click();
    const bottom = async () => {
      const { y, height } = (await viewer(page)
        .getByRole("img")
        .boundingBox())!;
      return Math.round(y + height);
    };
    await expect.poll(bottom).toBeLessThanOrEqual(phone.height - 34);
  });

  for (const [colorScheme, around, filter] of [
    ["light", [0xd8, 0xd6, 0xd2], "none"],
    ["dark", [0x17, 0x17, 0x17], "brightness(0.86)"],
  ] as const) {
    test(`in ${colorScheme} mode it has the right color around the screen, the right filter on it, and no serious axe problems`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColors[colorScheme],
      );
      await pictureButton(page, "Client form").click();
      await expectShows(page, 1);
      const { height } = page.viewportSize()!;
      // The bottom left corner, clear of the words. The page behind it is 3%
      // visible, which can change a channel by a few steps.
      const clip = { x: 2, y: height - 8, width: 6, height: 6 };
      const { data } = await pixels(page, clip);
      around.forEach((value, channel) =>
        expect(Math.abs(data[channel] - value)).toBeLessThanOrEqual(5),
      );
      // In dark mode that is the page's own color, so ask the viewer too.
      // On a phone it is solid, so the page doesn't show through.
      await expect(viewer(page)).toHaveCSS(
        "background-color",
        isPhoneWide(page) ? /^(rgb\(|color\(srgb [^/]*\)$)/ : /[ ,]0\.97\)$/,
      );
      await expect(viewer(page).getByRole("img")).toHaveCSS("filter", filter);

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.filter(({ impact }) =>
          ["serious", "critical"].includes(impact ?? ""),
        ),
      ).toEqual([]);
    });
  }
});

test.describe("a small screen answers", () => {
  test("a pointer shows “View” in the middle of the picture", async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.hasTouch, "a finger can't hover");
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(path);
    const button = pictureButton(page, "Client form");
    const label = button.getByText("View", { exact: true });
    await expect(label).toBeHidden();
    await button.hover();
    await expect(label).toBeVisible();
    const middle = ({ x, y, width, height }: DOMRect) => ({
      x: x + width / 2,
      y: y + height / 2,
    });
    const labelMiddle = middle((await label.boundingBox()) as DOMRect);
    const pictureMiddle = middle(
      (await page
        .getByRole("img", { name: allScreens[0].alt, exact: true })
        .boundingBox()) as DOMRect,
    );
    expect(Math.abs(labelMiddle.x - pictureMiddle.x)).toBeLessThan(1);
    expect(Math.abs(labelMiddle.y - pictureMiddle.y)).toBeLessThan(1);

    // The accent corners: a line along the first 24px of the picture's top edge.
    const { x, y } = (await button.boundingBox())!;
    const edge = {
      x: Math.round(x),
      y: Math.round(y) - 2,
      width: 24,
      height: 4,
    };
    expect(
      await countLinePixels(page, edge, isNear(focusColors.light)),
    ).toBeGreaterThanOrEqual(24);
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`keyboard focus with “View”, and the focus frame round the picture only, in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      const row = page.getByRole("list", { name: "Client side" });
      await row.focus();
      await pressTab(page);
      const button = pictureButton(page, "Client form");
      await expect(button).toBeFocused();
      await expect(button.getByText("View", { exact: true })).toBeVisible();
      await expectFocusFrameRoundPictureOnly(
        page,
        button,
        focusColors[colorScheme],
      );
    });
  }
});
