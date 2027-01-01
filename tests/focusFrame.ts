import { expect, test, type Locator, type Page } from "@playwright/test";
import { pixels, type Box } from "./pixels";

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
  const picture = control.locator(pictureOfControl);
  const isOverPicture = (await picture.count()) > 0;
  const box = (await (isOverPicture ? picture : control).boundingBox())!;
  if (isOverPicture) {
    // The lines lie on the picture's edge, half of them inside it. 1px more
    // keeps them whole where the browser draws them up to a pixel off the box.
    box.x += 3;
    box.y += 3;
    box.width -= 6;
    box.height -= 6;
  }
  if (await isInBottomBar(control)) {
    // The lines lie inside the item there, 3 to 5px from its edge. 1px more
    // keeps them whole where an item starts at half a pixel.
    box.x += 6;
    box.y += 6;
    box.width -= 12;
    box.height -= 12;
  }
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

/** From a link or button that lies over a picture and its words, to that picture: the focus frame goes round it. */
const pictureOfControl =
  "xpath=self::*[self::a or self::button]/preceding-sibling::*[contains(@class, 'picture-frame') or self::img]";

/**
 * Near enough to `wanted` to be it, blended edges and the grain included. The
 * hue counts too, by how far red is from green and blue: a dark blue-grey, as at
 * the edge of some screens, is no dark red.
 */
export function isNear(wanted: Color) {
  const parts = ([red, green, blue]: Color) => [
    red,
    green,
    blue,
    red - green,
    red - blue,
  ];
  const wantedParts = parts(wanted);
  return (color: Color) =>
    parts(color).every((value, i) => Math.abs(value - wantedParts[i]) < 45);
}

/** Moves keyboard focus to the next control, or one back. In Safari, Tab skips links unless Option is held. */
export async function pressTab(page: Page, way: "on" | "back" = "on") {
  const isSafari = test.info().project.name.startsWith("webkit");
  const keys = [isSafari && "Alt", way === "back" && "Shift", "Tab"];
  await page.keyboard.press(keys.filter(Boolean).join("+"));
}

function isInBottomBar(control: Locator) {
  return control.evaluate((element) => {
    const nav = element.closest("nav");
    return !!nav && getComputedStyle(nav).position === "fixed";
  });
}

/** How far the ends of the focus frame's lines stick out of view: past the window, or behind the bottom bar. */
export function focusFrameOutside(control: Locator) {
  return control.evaluate((element) => {
    // A How I work step's focus frame goes round the step, not its button.
    // The lines end 10px from a control, and 9px from a link's block.
    const words = element.matches(".stand-alone-link") && element.children[0];
    const step = element.closest(".board-phase");
    // On a picture's own edge, the lines end 6px from it. The words under the
    // picture belong to the link too, but have no lines.
    const picture =
      element.matches(".picture-cover, .video-cover") &&
      element.parentElement!.querySelector(".picture-frame, img");
    const box = (words || step || picture || element).getBoundingClientRect();
    let reach = words ? 9 : picture ? 6 : 10;
    // A row's own outline lies inside it.
    if (element.matches(".picture-row-window > ul")) reach = 0;
    const view = {
      top: 0,
      bottom: innerHeight,
      left: 0,
      right: document.documentElement.clientWidth,
    };
    // Below 1024px the bottom bar covers the end of the window. The focus
    // frame of its own items stays inside it.
    const bar = [...document.querySelectorAll("nav")].find(
      (nav) =>
        nav.checkVisibility() && getComputedStyle(nav).position === "fixed",
    );
    if (bar?.contains(element)) {
      const { top, bottom, left, right } = bar.getBoundingClientRect();
      Object.assign(view, { top, bottom, left, right });
      reach = 2;
    } else if (bar) {
      view.bottom = Math.min(innerHeight, bar.getBoundingClientRect().top);
    }
    // The browser scrolls to whole pixels, so up to half a pixel can be lost.
    const lost = (distance: number) => (distance > 0.5 ? distance : 0);
    return {
      top: lost(view.top - (box.top - reach)),
      bottom: lost(box.bottom + reach - view.bottom),
      left: lost(view.left - (box.left - reach)),
      right: lost(box.right + reach - view.right),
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
      (it) =>
        it.getAttribute("aria-label") ??
        (it.closest("label") ?? it).textContent,
    );
    expect
      .soft(
        await focusFrameOutside(control),
        `how much of the focus frame round "${name}" is out of view`,
      )
      .toEqual(nothing);
    // The lines round a How I work step are checked in how-i-work.spec.ts, and
    // the plain outline of a row in projects.spec.ts.
    if (
      await control.evaluate(
        (it) => !!it.closest(".board-phase, .picture-row-window > ul:focus"),
      )
    ) {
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

/** How many of the pixels in a strip of the page have a line's color. */
export async function countLinePixels(
  page: Page,
  strip: Box,
  isLine: (color: Color) => boolean,
) {
  const { data } = await pixels(page, strip, "css");
  let count = 0;
  for (let at = 0; at < data.length; at += 4) {
    if (isLine([data[at], data[at + 1], data[at + 2]])) count++;
  }
  return count;
}

/** The accent, as the focus frame and the row's outline show it. */
export const focusColors: Record<"light" | "dark", Color> = {
  light: [0x60, 0x10, 0x1a],
  dark: [0xd9, 0x25, 0x3d],
};

/**
 * The focus frame goes round the picture of this card or screen, and none of it
 * runs on beside or under the words. `control` lies over both and has focus.
 */
export async function expectFocusFrameRoundPictureOnly(
  page: Page,
  control: Locator,
  focusFrame: Color,
) {
  const isLine = isNear(focusFrame);
  expect(await focusFrameSides(page, control, isLine)).toEqual(onAllSides);
  const picture = (await control.locator(pictureOfControl).boundingBox())!;
  const whole = (await control.boundingBox())!;
  const x = Math.round(whole.x);
  const y = Math.round(picture.y + picture.height) + 8;
  const width = Math.round(whole.width);
  const end = Math.round(whole.y + whole.height);
  expect(end - y, "there are words under the picture").toBeGreaterThan(30);
  for (const [side, strip] of Object.entries({
    left: { x: x - 7, y, width: 7, height: end - y },
    right: { x: x + width, y, width: 7, height: end - y },
    bottom: { x, y: end, width, height: 7 },
  })) {
    const lines = await countLinePixels(page, strip, isLine);
    expect(lines, `the frame's color, ${side} of the words`).toBe(0);
  }
}
