import { expect, test, type Locator, type Page } from "@playwright/test";
import { pages } from "./pages";
import { pixels } from "./pixels";
import {
  desktop,
  navigations,
  openPhoneNavigation,
  phone,
  sidebarOf,
} from "./steps";

// Corners, the keyboard focus frame and the links that stand alone. axe in
// light and dark mode is covered in site.spec.ts, and the focus frame round a How I
// work step in how-i-work.spec.ts.

type Color = readonly [red: number, green: number, blue: number];

const schemes = {
  light: {
    focusFrame: [0x60, 0x10, 0x1a],
    block: [0x60, 0x10, 0x1a],
    onBlock: "rgb(244, 242, 238)",
  },
  dark: {
    focusFrame: [0xd9, 0x25, 0x3d],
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

/** The visible words of each link in `place`, without the note for screen readers. */
async function linkLabels(place: Locator) {
  const labels = await place.getByRole("link").allTextContents();
  return labels.map((label) => label.replace(", opens in a new tab", ""));
}

/** Every link in `place` whose visible words are `label`, and those words. */
async function linksIn(place: Locator, label: string) {
  const labels = await linkLabels(place);
  const links = await place.getByRole("link").all();
  return links
    .filter((_, i) => labels[i] === label)
    .map((link) => ({ link, words: link.locator("span").first() }));
}

/** All the links of one place in the list above. Fails when one is missing. */
async function targetsIn(place: Locator, labels: string[]) {
  await expect(place.getByRole("link").first()).toBeVisible();
  const targets = [];
  for (const label of labels) {
    const found = await linksIn(place, label);
    expect(found, `links called "${label}"`).not.toHaveLength(0);
    targets.push(...found);
  }
  return targets;
}

/** Opens a page whose links don't go anywhere when pressed. */
async function openWithoutLeaving(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() =>
    window.addEventListener("click", (event) => event.preventDefault(), true),
  );
}

type StandAloneLink = Awaited<ReturnType<typeof linksIn>>[number];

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
async function focusFrameSides(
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

  /** How far the ends of the focus frame's lines may stick out of the window. */
  function focusFrameOutside(control: Locator) {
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
        document
          .querySelector("main, footer")!
          .parentElement!.contains(element);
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
  async function expectFocusFrameOnEach(
    page: Page,
    controls: Locator[],
    focusFrame: Color,
  ) {
    // In Safari, Tab skips links unless Option is held.
    const isSafari = test.info().project.name.startsWith("webkit");
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) {
      await page.keyboard.press(isSafari ? "Alt+Tab" : "Tab");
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

  // Each project's own window in both modes, and two small windows, where the
  // browser scrolls to nearly every control.
  for (const { colorScheme, window } of [
    { colorScheme: "light", window: null },
    { colorScheme: "dark", window: null },
    { colorScheme: "light", window: { width: 375, height: 667 } },
    { colorScheme: "light", window: { width: 1024, height: 600 } },
  ] as const) {
    const size = window ? `at ${window.width} × ${window.height}` : "";
    for (const { path } of pages) {
      test(
        `Tab shows the whole focus frame on every link, button and the theme switch on ${path} in ${colorScheme} mode ${size}`.trim(),
        async ({ page }) => {
          await page.emulateMedia({ colorScheme });
          if (window) await page.setViewportSize(window);
          await page.goto(path);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          // Tab stops once at the theme switch, on the chosen radio button.
          const controls = page
            .locator("a, button, input:checked")
            .filter({ visible: true });
          await expectFocusFrameOnEach(
            page,
            await controls.all(),
            schemes[colorScheme].focusFrame,
          );
        },
      );
    }
  }

  for (const colorScheme of colorSchemes) {
    test(`the focus frame follows the arrow keys through the theme switch, starting in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      const stop = (name: string) => page.getByRole("radio", { name });
      const sidesOf = (name: string, mode: "light" | "dark") =>
        focusFrameSides(page, stop(name), isNear(schemes[mode].focusFrame));
      const onNoSide = { top: false, bottom: false, left: false, right: false };

      // A click shows no focus frame, also with Shift or Ctrl. The arrow keys
      // that follow it do.
      await stop("System").click();
      await page.keyboard.press("Shift");
      await page.keyboard.press("Control");
      expect(await sidesOf("System", colorScheme)).toEqual(onNoSide);
      // Not on past the last stop: only some browsers go round to the first.
      for (const [key, name, mode] of [
        ["ArrowRight", "Dark", "dark"],
        ["ArrowLeft", "System", colorScheme],
        ["ArrowLeft", "Light", "light"],
      ] as const) {
        await page.keyboard.press(key);
        await expect(stop(name)).toBeFocused();
        await expect(stop(name)).toBeChecked();
        expect(
          await sidesOf(name, mode),
          `the focus frame round ${name}`,
        ).toEqual(onAllSides);
      }
      await stop("Dark").click();
      expect(await sidesOf("Dark", "dark")).toEqual(onNoSide);
    });
  }

  for (const [kind, gap, find] of [
    [
      "the main button",
      3,
      (page: Page) => page.getByRole("link", { name: "Email me" }),
    ],
    [
      "a small button",
      3,
      (page: Page) => page.getByRole("button", { name: "Replay all" }),
    ],
    [
      "a link with no border",
      3,
      (page: Page) => page.getByRole("link", { name: "Mhel Gruezo" }),
    ],
    [
      "the words of a link that stands alone",
      6,
      (page: Page) => inFooter(page).getByText("GitHub", { exact: true }),
    ],
  ] as const) {
    test(`the focus frame is ${gap}px from ${kind}, and its lines cross and end 5px past the corners`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/");
      const target = find(page);
      await target.evaluate((element) =>
        element.closest<HTMLElement>("a, button")!.focus(),
      );
      await center(target);
      // The words themselves, without the padding that holds their block.
      const box = await target.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { x, y, width, height } = (
          element.localName === "span" ? range : element
        ).getBoundingClientRect();
        return { x, y, width, height };
      });
      const room = 16; // small enough to stay in the window at the top bar
      const x = Math.floor(box.x) - room;
      const y = Math.floor(box.y) - room;
      const image = await pixels(page, {
        x,
        y,
        width: Math.ceil(box.width) + 2 * room + 1,
        height: Math.ceil(box.height) + 2 * room + 1,
      });
      const scale = await page.evaluate(() => devicePixelRatio);
      const isLine = isNear(schemes.dark.focusFrame);
      const lineAt = (left: number, top: number) => {
        const column = Math.floor((left - x) * scale);
        const row = Math.floor((top - y) * scale);
        const at = (row * image.width + column) * 4;
        return isLine([image.data[at], image.data[at + 1], image.data[at + 2]]);
      };
      // Outward from a corner. The line lies from `gap` to `gap` + 2, and its
      // end is 5px further: look 1px before the end and 1px after it.
      const line = gap + 1;
      const end = gap + 2 + 5;
      const corners = [
        [box.x, box.y, -1, -1],
        [box.x + box.width, box.y, 1, -1],
        [box.x, box.y + box.height, -1, 1],
        [box.x + box.width, box.y + box.height, 1, 1],
      ];
      for (const [left, top, outX, outY] of corners) {
        const at = (across: number, down: number) =>
          lineAt(left + outX * across, top + outY * down);
        expect(at(end - 1, line), "the level line runs past").toBe(true);
        expect(at(end + 1, line), "the level line ends").toBe(false);
        expect(at(line, end - 1), "the upright line runs past").toBe(true);
        expect(at(line, end + 1), "the upright line ends").toBe(false);
      }
    });
  }

  for (const colorScheme of colorSchemes) {
    test(`Tab shows the whole focus frame on every link in the menu in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize(navigations.menu.viewport);
      await page.goto("/");
      const menu = await navigations.menu.open(page);
      await expectFocusFrameOnEach(
        page,
        await menu.getByRole("link").all(),
        schemes[colorScheme].focusFrame,
      );
    });
  }
});

test.describe("links that stand alone", () => {
  for (const { place, path, within, links } of standAloneLinks) {
    test(`the list above holds every link in ${place}`, async ({ page }) => {
      await page.setViewportSize(desktop);
      await page.goto(path);
      await expect(within(page).getByRole("link").first()).toBeVisible();
      // The one link there that isn't on it: the owner's name.
      const others = place === "the sidebar" ? ["Mhel Gruezo"] : [];
      expect(new Set(await linkLabels(within(page)))).toEqual(
        new Set([...others, ...links]),
      );
    });
  }

  // Any new link fails here until it gets the block, or a place in this list.
  // A link inside a sentence belongs in the list too.
  for (const { path } of pages) {
    for (const viewport of [desktop, phone]) {
      test(`every link on ${path} at ${viewport.width}px has the block and its inner <span>, but for the named ones`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: "light" });
        await page.setViewportSize(viewport);
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (viewport === phone) {
          await openPhoneNavigation(page);
          // That was a click. A key press makes the focus below the keyboard's.
          await page.keyboard.press("Tab");
        }

        // The place each one is in, and its words.
        const withoutBlock = [
          "page: Skip to content",
          "header: Mhel Gruezo",
          ...(path === "/"
            ? [
                "Mhel Gruezo: Email me",
                "Mhel Gruezo: Resume (PDF)",
                "Projects: Read the case study",
              ]
            : []),
          // The phone menu, until the bottom bar replaces it.
          ...(viewport === phone
            ? [
                "menu: Projects",
                "menu: How I work",
                "menu: Experience",
                "menu: About",
                `menu: ${email}`,
                "menu: Resume (PDF)",
                "menu: GitHub",
                "menu: LinkedIn",
              ]
            : []),
        ];
        const found = await page
          .locator("a")
          .filter({ visible: true })
          .evaluateAll(
            (links, block) =>
              links.flatMap((link) => {
                link.focus();
                const words = link.firstElementChild;
                const hasBlock =
                  words?.localName === "span" &&
                  link.childNodes.length === 1 &&
                  getComputedStyle(words).backgroundColor === block;
                if (hasBlock) return [];
                const place = link.closest(
                  "#menu, section, header, footer, main",
                );
                const name = !place
                  ? "page"
                  : place.id === "menu"
                    ? "menu"
                    : place.localName === "section"
                      ? place.querySelector("h1, h2")?.textContent
                      : place.localName;
                const label = link.textContent.replace(
                  ", opens in a new tab",
                  "",
                );
                return [`${name}: ${label}`];
              }),
            `rgb(${schemes.light.block.join(", ")})`,
          );
        expect(found.sort()).toEqual(withoutBlock.sort());
      });
    }
  }

  test("the block snaps on, with nothing fading", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const [{ link }] = await targetsIn(inFooter(page), ["GitHub"]);
    const fading = await link.evaluate((element) => {
      element.getBoundingClientRect();
      element.focus();
      return element.getAnimations({ subtree: true }).length;
    });
    await expect(link).toBeFocused();
    expect(fading).toBe(0);
  });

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
        // The page is asked, because the CSS follows the same answer.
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
        const targets = await targetsIn(within(page), links);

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
      const [{ link, words }] = await targetsIn(within(page), [email]);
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
      expect(await focusFrameSides(page, control, isLine)).toEqual(onAllSides);
    }
  });

  test("keyboard focus shows a line round a whole How I work step", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const step = page.getByRole("listitem").filter({
      has: page.getByRole("button", { name: "Plan: play this phase" }),
    });
    await step.getByRole("button").focus();
    await center(step);
    const box = (await step.boundingBox())!;
    const room = 12;
    const x = Math.floor(box.x) - room;
    const y = Math.floor(box.y) - room;
    const { width, height, data } = await pixels(page, {
      x,
      y,
      width: Math.ceil(box.width) + 2 * room,
      height: Math.ceil(box.height) + 2 * room,
    });
    const scale = await page.evaluate(() => devicePixelRatio);
    /** Is it black, this far from the top left of the step? */
    const isLine = (across: number, down: number) => {
      const column = Math.floor((box.x + across - x) * scale);
      const row = Math.floor((box.y + down - y) * scale);
      const at = (row * width + column) * 4;
      return column < width && row < height && data[at] < 128;
    };
    // The steps touch here, so the lines lie 3 to 5px outside the step at the
    // sides, and 2px inside it at the top and bottom, with 2px of line.
    const along = (length: number) =>
      Array.from({ length: Math.floor(length) - 8 }, (_, i) => i + 4);
    const shows = {
      left: along(box.height).every((down) => isLine(-4, down)),
      right: along(box.height).every((down) => isLine(box.width + 4, down)),
      top: along(box.width).every((across) => isLine(across, 1)),
      bottom: along(box.width).every((across) =>
        isLine(across, box.height - 1),
      ),
    };
    expect(shows).toEqual(onAllSides);
  });

  for (const { place, path, within, atRest, links } of standAloneLinks) {
    test(`links that stand alone in ${place} get a thick underline on hover, press and focus`, async ({
      page,
    }) => {
      test.skip(!!test.info().project.use.hasTouch, "touch has no hover");
      await openWithoutLeaving(page, path);
      const targets = (await targetsIn(within(page), links)).map(
        ({ link }) => link,
      );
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
