import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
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
  await expect(open.getByRole("img")).toHaveAttribute(
    "src",
    `/screens/${file}-wide.webp`,
  );
}

test.describe("the viewer", () => {
  test("a click opens the picture, and Previous and Next go through all 11 and wrap round", async ({
    page,
  }) => {
    await page.goto(path);
    expect(count).toBe(11);
    await pictureButton(page, "Set as reference").click();
    await expectShows(page, 4);
    for (const place of [5, 6, 7, 8, 9, 10, 11, 1, 2]) {
      await viewerButton(page, "Next").click();
      await expectShows(page, place);
    }
    for (const place of [1, 11, 10]) {
      await viewerButton(page, "Previous").click();
      await expectShows(page, place);
    }
  });

  test("Enter opens it, and the arrow keys wrap round, also after a click on the picture", async ({
    page,
  }) => {
    await page.goto(path);
    await pictureButton(page, "Design feel").focus();
    await page.keyboard.press("Enter");
    await expectShows(page, 2);
    for (const [key, place] of [
      ["ArrowLeft", 1],
      ["ArrowLeft", 11],
      ["ArrowRight", 1],
    ] as const) {
      await page.keyboard.press(key);
      await expectShows(page, place);
    }
    await viewer(page).getByRole("img").click();
    await page.keyboard.press("ArrowRight");
    await expectShows(page, 2);
  });

  for (const [way, close] of [
    ["Escape", (page: Page) => page.keyboard.press("Escape")],
    ["Close", (page: Page) => viewerButton(page, "Close").click()],
    [
      "a click beside the picture",
      async (page: Page) => {
        const { x, y, height } = (await viewer(page)
          .getByRole("img")
          .boundingBox())!;
        await page.mouse.click(x - 10, y + height / 2);
      },
    ],
    [
      "a click in the empty space above the picture",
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

  for (const colorScheme of ["light", "dark"] as const) {
    test(`its three buttons get the focus frame, in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await pictureButton(page, "Client form").focus();
      await page.keyboard.press("Enter");
      for (const name of ["Close", "Next", "Previous"] as const) {
        const button = viewerButton(page, name);
        await expect(button).toBeFocused();
        expect(
          await focusFrameSides(page, button, isNear(focusColors[colorScheme])),
          `the focus frame round ${name}`,
        ).toEqual(onAllSides);
        await pressTab(page, "back");
      }
    });
  }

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

  for (const { viewport, version, others } of [
    { viewport: desktop, version: "wide", others: "phone" },
    { viewport: phone, version: "phone", others: "wide" },
  ]) {
    test(`at ${viewport.width}px a large screen loads only when it is opened, in its ${version} version`, async ({
      page,
    }) => {
      const requested: string[] = [];
      page.on("request", (request) => {
        const file = request.url().match(/\/screens\/(.*)\.webp$/)?.[1];
        if (file && !file.endsWith("-small")) requested.push(file);
      });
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
      expect(requested).toEqual([`03-template-hub-${version}`]);
      await viewerButton(page, "Next").click();
      await expect
        .poll(() => requested)
        .toEqual([
          `03-template-hub-${version}`,
          `04-set-as-reference-${version}`,
        ]);
      await expect.poll(loadedWidth).toBeGreaterThan(0);
      expect(requested.join()).not.toContain(others);
    });
  }

  // From ticket #41. On a phone, 390:844 with 8.5rem free above; the 1.5rem
  // below is the prototype's.
  for (const { viewport, box } of [
    { viewport: desktop, box: { x: 85.3, y: 88, width: 1109.3, height: 624 } },
    { viewport: phone, box: { x: 37, y: 136, width: 316, height: 684 } },
  ]) {
    test(`every opened screen has the same size and place at ${viewport.width} × ${viewport.height}`, async ({
      page,
    }) => {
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
    test(`at ${width}px the buttons stay in place from screen to screen, clear of the picture`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: phone.height });
      await page.goto(path);
      await pictureButton(page, "Client form").click();
      const top = (await viewerButton(page, "Next").boundingBox())!.y;
      const lines = new Set<number>();
      for (let place = 1; place <= count; place++) {
        await expectShows(page, place);
        const button = (await viewerButton(page, "Next").boundingBox())!;
        const picture = (await viewer(page).getByRole("img").boundingBox())!;
        expect(button.y, `Next on screen ${place}`).toBeCloseTo(top, 1);
        // The focus frame reaches 10px out of a button.
        expect(
          picture.y - (button.y + button.height),
          `the room above the picture on screen ${place}`,
        ).toBeGreaterThanOrEqual(10);
        const line = viewer(page).getByText(allScreens[place - 1].line);
        lines.add(Math.round((await line.boundingBox())!.height));
        await viewerButton(page, "Next").click();
      }
      expect(lines.size, "some lines wrap and some don't").toBe(2);
    });
  }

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
      await expect(viewer(page)).toHaveCSS("background-color", /[ ,]0\.97\)$/);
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
