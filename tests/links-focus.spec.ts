import { expect, test, type Locator, type Page } from "@playwright/test";
import { pages } from "./pages";
import { pixels } from "./pixels";
import { desktop, navigations, sidebarOf } from "./steps";

// Corners, the keyboard focus frame and the links that stand alone. axe in
// light and dark mode is covered in site.spec.ts, and the frame round a How I
// work step in how-i-work.spec.ts.

type Color = readonly [red: number, green: number, blue: number];

const schemes = {
  light: {
    frame: [0x60, 0x10, 0x1a],
    block: [0x60, 0x10, 0x1a],
    onBlock: "rgb(244, 242, 238)",
  },
  dark: {
    frame: [0xd9, 0x25, 0x3d],
    block: [0x84, 0x15, 0x24],
    onBlock: "rgb(233, 231, 227)",
  },
} as const;
const colorSchemes = ["light", "dark"] as const;

const email = "mhelgruezo@gmail.com";
const resume = "Resume (PDF)";
const inMain = (page: Page) => page.getByRole("main");
const inFooter = (page: Page) => page.getByRole("contentinfo");

/** Every link that stands alone, by its visible words, as ticket #37 lists them. */
const standAloneLinks = [
  {
    place: "the sidebar",
    path: "/",
    within: sidebarOf,
    atRest: "none",
    links: [
      "Projects",
      "How I work",
      "Experience",
      "About",
      email,
      resume,
      "GitHub",
      "LinkedIn",
    ],
  },
  {
    place: "the footer",
    path: "/",
    within: inFooter,
    atRest: "underline",
    links: [email, resume, "GitHub", "LinkedIn", "How I built this"],
  },
  {
    place: "Experience",
    path: "/",
    within: (page: Page) => page.getByRole("region", { name: "Experience" }),
    atRest: "underline",
    links: [
      "Verify",
      "All my badges on Credly",
      "Full details in my resume (PDF)",
    ],
  },
  {
    place: "the case study",
    path: "/projects/ai-content-generator",
    within: inMain,
    atRest: "underline",
    links: ["Projects", email],
  },
  {
    place: "the 404 page",
    path: "/no-such-page",
    within: inMain,
    atRest: "underline",
    links: ["Go to the home page", email],
  },
];

/** The first link in `place` whose visible words are `label`, and those words. */
function linkIn(place: Locator, label: string) {
  const page = place.page();
  const link = place
    .getByRole("link")
    .filter({
      has: page
        .getByText(label, { exact: true })
        // A link that opens a new tab also says so, to screen readers only.
        .or(page.getByText(`${label}, opens in a new tab`, { exact: true })),
    })
    .first();
  return { link, words: link.locator("span").first() };
}

/** Opens a page whose links don't go anywhere when pressed. */
async function openWithoutLeaving(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() =>
    window.addEventListener("click", (event) => event.preventDefault(), true),
  );
}

type StandAloneLink = ReturnType<typeof linkIn>;

/** Puts the control in the middle of the window, clear of the fixed top bar. */
async function center(control: Locator) {
  await control.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
}

/**
 * On which sides of a control the focus frame shows: a line exactly 2px thick,
 * within 10px of the control, along the whole side. The thickness tells it
 * from the 4px block and from a neighbor's thin underline.
 */
async function frameSides(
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
const onAllSides = { top: true, bottom: true, left: true, right: true };

/** Near enough to `wanted` to be it, blended edges and the grain included. */
function isNear(wanted: Color) {
  return (color: Color) =>
    wanted.every((value, channel) => Math.abs(color[channel] - value) < 45);
}

test.describe("corners", () => {
  for (const { path } of pages) {
    test(`no corner is rounded on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const rounded = await page.evaluate(() =>
        [...document.querySelectorAll("body, body *")].flatMap((element) =>
          [undefined, "::before", "::after"]
            .filter(
              (part) =>
                !/^0px( 0px)*$/.test(
                  getComputedStyle(element, part).borderRadius,
                ),
            )
            .map((part) => `${element.outerHTML.slice(0, 80)} ${part ?? ""}`),
        ),
      );
      expect(rounded).toEqual([]);
    });
  }
});

test.describe("keyboard focus", () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

  /** Focuses each control in turn and looks for the frame round it. */
  async function expectFrameOnEach(
    page: Page,
    controls: Locator[],
    frame: Color,
  ) {
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) {
      await control.focus();
      await center(control);
      expect
        .soft(
          await frameSides(page, control, isNear(frame)),
          `the frame round "${await control.innerText()}"`,
        )
        .toEqual(onAllSides);
    }
  }

  for (const colorScheme of colorSchemes) {
    for (const { path } of pages) {
      test(`the frame shows on all four sides of every link and button on ${path} in ${colorScheme} mode`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        // A How I work step's frame goes round the step, not its button.
        const controls = page
          .locator("a, button:not(.board-phase button)")
          .filter({ visible: true });
        await expectFrameOnEach(
          page,
          await controls.all(),
          schemes[colorScheme].frame,
        );
      });
    }
  }

  test("the frame shows on all four sides of every link in the menu", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize(navigations.menu.viewport);
    await page.goto("/");
    const menu = await navigations.menu.open(page);
    await page.keyboard.press("Tab"); // the visitor is on the keyboard now
    await expectFrameOnEach(
      page,
      await menu.getByRole("link").all(),
      schemes.light.frame,
    );
  });
});

test.describe("links that stand alone", () => {
  for (const colorScheme of colorSchemes) {
    for (const { place, path, within, atRest, links } of standAloneLinks) {
      test(`in ${place}, the block shows on hover, press and focus in ${colorScheme} mode`, async ({
        page,
      }) => {
        const { block, onBlock } = schemes[colorScheme];
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        // The sidebar shows only on a wide window.
        if (place === "the sidebar") await page.setViewportSize(desktop);
        await openWithoutLeaving(page, path);
        // Asked, because Playwright's iPhone says it has a mouse.
        const hasHover = await page.evaluate(
          () => matchMedia("(hover: hover)").matches,
        );

        const expectBlock = async ({ link, words }: StandAloneLink) => {
          await expect(words).toHaveCSS(
            "background-color",
            `rgb(${block.join(", ")})`,
          );
          await expect(link).toHaveCSS("color", onBlock);
        };
        const expectRest = async ({ link, words }: StandAloneLink) => {
          await expect(words).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
          await expect(link).toHaveCSS("text-decoration-line", atRest);
        };
        const targets = links.map((label) => linkIn(within(page), label));

        // Focus first: after a mouse press, Safari no longer counts focus set
        // by a script as the keyboard's.
        for (const target of targets) {
          await expectRest(target);
          await target.link.focus();
          await expectBlock(target);
          await target.link.blur();
        }
        for (const target of targets) {
          await center(target.link);
          await target.link.hover();
          // A touch screen has no hover: the block waits for the press.
          await (hasHover ? expectBlock(target) : expectRest(target));
          await page.mouse.down();
          await expectBlock(target);
          await page.mouse.up();
          await page.mouse.move(0, 0);
          await expectRest(target);
        }
      });
    }
  }

  for (const [place, within] of [
    ["the footer", inFooter],
    ["the sidebar", sidebarOf],
  ] as const) {
    test(`an email that wraps in ${place} gets a block on each line, 4px past the words`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: "light" });
      if (place === "the sidebar") await page.setViewportSize(desktop);
      await page.goto("/");
      const { link, words } = linkIn(within(page), email);
      await link.evaluate((element) => (element.style.maxWidth = "7.5rem"));
      await center(link);
      await link.hover();
      await page.mouse.down();

      const lines = await words.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return [...range.getClientRects()].map(({ x, y, width, height }) => ({
          x,
          y,
          width,
          height,
        }));
      });
      expect(lines).toHaveLength(2);
      const isBlock = isNear(schemes.light.block);
      /** The share of a strip that has the block's color. */
      const share = async (
        x: number,
        y: number,
        width: number,
        height: number,
      ) => {
        const { data } = await pixels(page, { x, y, width, height });
        let inside = 0;
        for (let at = 0; at < data.length; at += 4) {
          if (isBlock([data[at], data[at + 1], data[at + 2]])) inside++;
        }
        return inside / (data.length / 4);
      };
      for (const { x, y, width, height } of lines) {
        // Strips from 1 to 3px out, on each side of the line's words.
        expect(await share(x, y - 3, width, 2), "above").toBe(1);
        expect(await share(x, y + height + 1, width, 2), "below").toBe(1);
        expect(await share(x - 3, y, 2, height), "left").toBe(1);
        expect(await share(x + width + 1, y, 2, height), "right").toBe(1);
        // And it ends there: it follows each line, not the whole link's box.
        // The middle of the line, clear of the other line's block.
        const middle = y + height / 2 - 2;
        expect(await share(x + width + 6, middle, 4, 4), "past it").toBe(0);
        expect(await share(x - 10, middle, 4, 4), "before it").toBe(0);
      }
    });
  }
});

test.describe("in high-contrast mode", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium can imitate it.",
  );
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
    await page.setViewportSize(desktop);
    await page.goto("/");
  });

  test("keyboard focus shows a line on all four sides", async ({ page }) => {
    const sidebar = sidebarOf(page);
    // The page is white there, so anything far from white is a line.
    const isLine = (color: Color) => color.some((value) => value < 128);
    for (const control of [
      page.getByRole("link", { name: "Email me" }),
      sidebar.getByRole("link", { name: "GitHub" }),
      inFooter(page).getByRole("link", { name: "GitHub" }),
      sidebar.getByRole("button", { name: "Copy address" }),
    ]) {
      await control.focus();
      await center(control);
      expect(await frameSides(page, control, isLine)).toEqual(onAllSides);
    }
  });

  for (const { place, path, within, atRest, links } of standAloneLinks) {
    test(`links that stand alone in ${place} get a thick underline on hover, press and focus`, async ({
      page,
    }) => {
      test.skip(!!test.info().project.use.hasTouch, "touch has no hover");
      await openWithoutLeaving(page, path);
      const targets = links.map((label) => linkIn(within(page), label).link);
      const expectThickUnderline = async (link: Locator) => {
        await expect(link).toHaveCSS("text-decoration-line", "underline");
        await expect(link).toHaveCSS("text-decoration-thickness", "3px");
      };
      // Focus first, as above.
      for (const link of targets) {
        await expect(link).toHaveCSS("text-decoration-line", atRest);
        await expect(link).toHaveCSS("text-decoration-thickness", "1px");
        await link.focus();
        await expectThickUnderline(link);
        await link.blur();
      }
      for (const link of targets) {
        await center(link);
        await link.hover();
        await expectThickUnderline(link);
        await page.mouse.down();
        await expectThickUnderline(link);
        await page.mouse.up();
        await page.mouse.move(0, 0);
      }
    });
  }
});
