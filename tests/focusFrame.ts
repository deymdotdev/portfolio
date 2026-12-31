import { expect, test, type Locator, type Page } from "@playwright/test";
import { pixels } from "./pixels";

// The keyboard focus frame: reaching a control with Tab, and whether its whole
// focus frame is in view and shows on all four sides.

export type Color = readonly [red: number, green: number, blue: number];

/**
 * On which sides of a control the focus frame shows: a line exactly 2px thick,
 * within 10px of the control, along the whole side. The thickness tells it
 * from the 4px block and from a neighbor's thin underline.
 */
export async function focusFrameSides(
  page: Page,
  control: Locator,
  isLine: (color: Color) => boolean,
) {
  const reach = 10;
  const box = (await control.boundingBox())!;
  // Whole pixels, so the picture has no blended edges.
  const x = Math.floor(box.x) - reach;
  const y = Math.floor(box.y) - reach;
  const { width, height, data } = await pixels(page, {
    x,
    y,
    width: Math.ceil(box.x + box.width) + reach - x,
    height: Math.ceil(box.y + box.height) + reach - y,
  });
  const scale = await page.evaluate(() => devicePixelRatio);
  const depth = Math.round(reach * scale);
  const lineAt = (x: number, y: number) => {
    const at = (y * width + x) * 4;
    return isLine([data[at], data[at + 1], data[at + 2]]);
  };
  /** `at(along, inward)`: a pixel, by its place along the side and its distance in. */
  const shows = (
    length: number,
    at: (along: number, inward: number) => boolean,
  ) => {
    // Not the last 2px at each end, where the other lines can cross.
    const start = depth + Math.round(2 * scale);
    for (let along = start; along < length - start; along++) {
      const strip = Array.from({ length: depth }, (_, inward) =>
        at(along, inward) ? "#" : " ",
      ).join("");
      const lines = strip.match(/#+/g) ?? [];
      if (!lines.some((line) => Math.round(line.length / scale) === 2)) {
        return false;
      }
    }
    return true;
  };
  return {
    top: shows(width, (x, inward) => lineAt(x, inward)),
    bottom: shows(width, (x, inward) => lineAt(x, height - 1 - inward)),
    left: shows(height, (y, inward) => lineAt(inward, y)),
    right: shows(height, (y, inward) => lineAt(width - 1 - inward, y)),
  };
}
export const onAllSides = { top: true, bottom: true, left: true, right: true };

/** Near enough to `wanted` to be it, blended edges and the grain included. */
export function isNear(wanted: Color) {
  return (color: Color) =>
    wanted.every((value, channel) => Math.abs(color[channel] - value) < 45);
}

/** Moves keyboard focus to the next control. In Safari, Tab skips links unless Option is held. */
export async function pressTab(page: Page) {
  const isSafari = test.info().project.name.startsWith("webkit");
  await page.keyboard.press(isSafari ? "Alt+Tab" : "Tab");
}

/** How far the ends of the focus frame's lines may stick out of the window. */
export function focusFrameOutside(control: Locator) {
  return control.evaluate((element) => {
    // A How I work step's focus frame goes round the step, not its button.
    // The lines end 10px from a control, and 9px from a link's block.
    const words = element.matches(".stand-alone-link") && element.children[0];
    const step = element.closest(".board-phase");
    const box = (words || step || element).getBoundingClientRect();
    const reach = words ? 9 : 10;
    // Below 1024px the fixed top bar covers the top of the page.
    const bar = [...document.querySelectorAll("header")].find(
      (header) => getComputedStyle(header).position === "fixed",
    );
    const isCovered =
      bar?.checkVisibility() &&
      document.querySelector("main, footer")!.parentElement!.contains(element);
    const top = isCovered ? bar!.getBoundingClientRect().bottom : 0;
    return {
      top: Math.max(0, top - (box.top - reach)),
      bottom: Math.max(0, box.bottom + reach - innerHeight),
      left: Math.max(0, reach - box.left),
      right: Math.max(
        0,
        box.right + reach - document.documentElement.clientWidth,
      ),
    };
  });
}
const nothing = { top: 0, bottom: 0, left: 0, right: 0 };

/**
 * Goes through the controls with the Tab key, as a visitor does, and looks
 * for the whole focus frame round each one. The browser alone scrolls.
 */
export async function expectFocusFrameOnEach(
  page: Page,
  controls: Locator[],
  focusFrame: Color,
) {
  expect(controls.length).toBeGreaterThan(0);
  for (const control of controls) {
    await pressTab(page);
    await expect(control).toBeFocused();
    const name = await control.evaluate(
      (it) => (it.closest("label") ?? it).textContent,
    );
    expect
      .soft(
        await focusFrameOutside(control),
        `how much of the focus frame round "${name}" is out of view`,
      )
      .toEqual(nothing);
    // The lines round a How I work step are checked in how-i-work.spec.ts.
    if (await control.evaluate((it) => !!it.closest(".board-phase"))) {
      continue;
    }
    expect
      .soft(
        await focusFrameSides(page, control, isNear(focusFrame)),
        `the focus frame round "${name}"`,
      )
      .toEqual(onAllSides);
  }
}
