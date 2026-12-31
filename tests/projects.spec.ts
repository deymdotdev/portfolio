import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  focusFrameSides,
  isNear,
  onAllSides,
  pressTab,
  type Color,
} from "./focusFrame";
import { pixels, type Box } from "./pixels";
import {
  expectAtSection,
  expectNoSidewaysScroll,
  followSectionLink,
  phone,
  waitUntilStill,
} from "./steps";

const capstone = "AI Content Generator and Template Hub";
const dailyTimeRecord = "Daily time record and payroll app";
const upNextTitles = ["Photography site", "Diagram learning tool"];
const noScreens = "No screens yet";

function projectsSection(page: Page) {
  return page.getByRole("region", { name: "Projects" });
}

function card(page: Page, title: string) {
  return projectsSection(page).getByRole("article", { name: title });
}

test.describe("Projects section", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("comes after the hero, with the heading Projects and the id projects", async ({
    page,
  }) => {
    const section = projectsSection(page);
    await expect(section).toHaveAttribute("id", "projects");
    await expect(
      section.getByRole("heading", { level: 2, name: "Projects" }),
    ).toBeVisible();

    const heroBottom = await page
      .getByRole("region", { name: "Mhel Gruezo" })
      .evaluate((hero) => hero.getBoundingClientRect().bottom);
    const sectionTop = await section.evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    expect(sectionTop).toBeGreaterThanOrEqual(heroBottom);
  });

  test("shows the capstone, then the daily time record, then the Up next lines", async ({
    page,
  }) => {
    const text = (await projectsSection(page).textContent()) ?? "";
    const positions = [capstone, dailyTimeRecord, ...upNextTitles].map(
      (title) => text.indexOf(title),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  test("shows only a title and one grey line on each card", async ({
    page,
  }) => {
    for (const [title, line] of [
      [capstone, "2024–2025"],
      [dailyTimeRecord, "Building"],
    ]) {
      const one = card(page, title);
      await expect(
        one.getByRole("heading", { level: 3, name: title }),
      ).toBeVisible();
      await expect(one.getByRole("paragraph").last()).toHaveText(line);
    }
    await expect(card(page, capstone)).toHaveText(
      `${capstone}2024–2025Read the case study`,
    );
    await expect(card(page, dailyTimeRecord)).toHaveText(
      `${noScreens}${dailyTimeRecord}Building`,
    );
  });

  test("the capstone card shows its picture, and a click on its title opens the case study", async ({
    page,
  }) => {
    const picture = card(page, capstone).getByRole("img", {
      name: "The BoydTech Design landing page, with its logo and the tagline “Websites, Marketing, Consulting”",
      exact: true,
    });
    await picture.scrollIntoViewIfNeeded();
    // It loaded: a broken picture has no size of its own.
    await expect
      .poll(() =>
        picture.evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBe(720);

    // Far from the label in the picture's middle: the whole card is the link.
    const title = (await card(page, capstone)
      .getByRole("heading", { name: capstone })
      .boundingBox())!;
    await page.mouse.click(title.x + 10, title.y + title.height / 2);
    await expect(page).toHaveURL("/projects/ai-content-generator");
  });

  test("the daily time record card says “No screens yet” and opens nothing", async ({
    page,
  }) => {
    const one = card(page, dailyTimeRecord);
    await expect(one.getByText(noScreens)).toBeVisible();
    await expect(one.getByRole("img")).toHaveCount(0);
    await expect(one.getByRole("link")).toHaveCount(0);
    await expect(one.getByRole("button")).toHaveCount(0);
  });

  test("Up next lines have no picture, status or link", async ({ page }) => {
    const upNext = projectsSection(page).getByRole("region", {
      name: "Up next",
    });
    for (const title of upNextTitles) {
      await expect(
        upNext.getByRole("heading", { level: 4, name: title }),
      ).toBeVisible();
    }
    await expect(upNext.getByRole("article")).toHaveCount(0);
    await expect(upNext.getByRole("img")).toHaveCount(0);
    await expect(upNext.getByRole("link")).toHaveCount(0);
    await expect(upNext).not.toContainText(noScreens);
    await expect(upNext).not.toContainText(/Finished|Building/);
  });
});

/** Wide enough for the arrows, too narrow for the whole row. */
const tablet = { width: 700, height: 900 };
/** One picture at 700px and the gap after it, from ticket #40: 304px and 8px. */
const onePicture = 312;

function row(page: Page) {
  return projectsSection(page).getByRole("list", { name: "Projects" });
}

function arrow(page: Page, name: "Previous project" | "Next project") {
  return projectsSection(page).getByRole("button", { name });
}

const scrolled = (page: Page) =>
  row(page).evaluate((element) => Math.round(element.scrollLeft));

const furthest = (page: Page) =>
  row(page).evaluate((element) => element.scrollWidth - element.clientWidth);

/** How many of the pixels in a strip of the page have a line's color. */
async function countLinePixels(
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
const focusColors: Record<"light" | "dark", Color> = {
  light: [0x60, 0x10, 0x1a],
  dark: [0xd9, 0x25, 0x3d],
};

async function openAt(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await page.goto("/");
  await row(page).scrollIntoViewIfNeeded();
}

/**
 * Three projects aren't enough to see a row move by one picture: it reaches its
 * end sooner. This adds copies of the last card, as if there were more projects.
 */
async function addMoreProjects(page: Page) {
  await row(page).evaluate((element) => {
    const [, last] = element.children;
    for (let i = 0; i < 3; i++) last.after(last.cloneNode(true));
  });
}

test.describe("the row", () => {
  test("an arrow moves it by one picture, and is disabled at its end of the row", async ({
    page,
  }) => {
    await openAt(page, tablet);
    await addMoreProjects(page);
    const back = arrow(page, "Previous project");
    const on = arrow(page, "Next project");
    await expect(back).toBeDisabled();
    await expect(on).toBeEnabled();

    await on.click();
    await expect.poll(() => scrolled(page)).toBe(onePicture);
    await expect(back).toBeEnabled();
    await on.click();
    await expect.poll(() => scrolled(page)).toBe(2 * onePicture);
    await back.click();
    await expect.poll(() => scrolled(page)).toBe(onePicture);
    await waitUntilStill(page, row(page));
    // Two quick presses, the second while the row still glides.
    await on.dblclick();
    await expect.poll(() => scrolled(page)).toBe(3 * onePicture);
    await expect(on).toBeEnabled();

    const end = await furthest(page);
    await on.click();
    await expect.poll(() => scrolled(page)).toBe(end);
    await expect(on).toBeDisabled();
    await expect(back).toBeEnabled();
  });

  test("the arrows are there while something doesn't fit, and gone when everything does", async ({
    page,
  }) => {
    for (const [width, count] of [
      [1240, 2],
      [1280, 0],
    ]) {
      await openAt(page, { width, height: 800 });
      await expect(row(page)).toBeInViewport();
      await expect(
        projectsSection(page).getByRole("button"),
        `arrows at ${width}px`,
      ).toHaveCount(count);
    }
  });

  test("phones have no arrows", async ({ page }) => {
    await openAt(page, phone);
    expect(await furthest(page), "there is more to see").toBeGreaterThan(0);
    await expect(projectsSection(page).getByRole("button")).toHaveCount(0);
  });

  test("a drag moves it and settles on a picture, without opening the one under the mouse", async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.hasTouch, "a finger scrolls it itself");
    await openAt(page, tablet);
    await addMoreProjects(page);
    const picture = (await card(page, capstone).boundingBox())!;
    const y = picture.y + 60;
    // Both ends lie on the capstone card, whose picture follows the mouse.
    await page.mouse.move(picture.x + 280, y);
    await page.mouse.down();
    await page.mouse.move(picture.x + 40, y, { steps: 10 });
    await expect.poll(() => scrolled(page), "it follows the mouse").toBe(240);
    await expect(row(page)).toHaveCSS("cursor", "grabbing");
    await page.mouse.up();

    // At least one picture on. A quick drag may glide past it, to the next.
    await waitUntilStill(page, row(page));
    const settled = await scrolled(page);
    expect(settled).toBeGreaterThan(0);
    expect(settled % onePicture, "it settles on a picture").toBe(0);
    await expect(page).toHaveURL("/");

    // And a plain click still opens it.
    await arrow(page, "Previous project").dblclick();
    await expect.poll(() => scrolled(page)).toBe(0);
    await card(page, capstone).getByRole("link").click();
    await expect(page).toHaveURL("/projects/ai-content-generator");
  });

  test("a drag ends when the browser missed the letting go", async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== "chromium-desktop",
      "Needs a mouse, and only Chromium can imitate it.",
    );
    await openAt(page, tablet);
    const picture = (await card(page, capstone).boundingBox())!;
    const y = picture.y + 60;
    await page.mouse.move(picture.x + 280, y);
    await page.mouse.down();
    await page.mouse.move(picture.x + 200, y, { steps: 4 });
    await expect(row(page)).toHaveCSS("cursor", "grabbing");

    // The mouse comes back with its button up, and no letting go before it.
    const devTools = await page.context().newCDPSession(page);
    const moveWithButtonUp = (x: number) =>
      devTools.send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x,
        y,
        button: "none",
        buttons: 0,
      });
    await moveWithButtonUp(picture.x + 190);
    await expect(row(page)).toHaveCSS("cursor", "grab");
    await waitUntilStill(page, row(page));
    const settled = await scrolled(page);
    await moveWithButtonUp(picture.x + 100);
    expect(await scrolled(page), "it no longer follows the mouse").toBe(
      settled,
    );
  });

  test("the arrow keys scroll it, and Tab brings the capstone card back into view", async ({
    page,
  }) => {
    await openAt(page, tablet);
    await arrow(page, "Next project").focus();
    await pressTab(page);
    await expect(row(page)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => scrolled(page)).toBeGreaterThan(100);
    await waitUntilStill(page, row(page));

    await pressTab(page);
    await expect(card(page, capstone).getByRole("link")).toBeFocused();
    await expect.poll(() => scrolled(page)).toBe(0);
  });

  test("with reduced motion, an arrow moves it at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAt(page, tablet);
    await addMoreProjects(page);
    await arrow(page, "Next project").focus();
    const moved = await arrow(page, "Next project").evaluate((button) => {
      (button as HTMLButtonElement).click();
      return button.closest("section")!.querySelector("ul")!.scrollLeft;
    });
    expect(moved).toBe(onePicture);
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`it has a plain square outline while it has keyboard focus, in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await openAt(page, tablet);
      await arrow(page, "Next project").focus();
      await pressTab(page);
      await expect(row(page)).toBeFocused();
      const box = (await row(page).boundingBox())!;
      const [left, top] = [Math.round(box.x), Math.round(box.y)];
      const right = Math.round(box.x + box.width);
      const bottom = Math.round(box.y + box.height);
      // Across each side. The right one counts most: the row fades out there,
      // and its outline must not.
      for (const [side, strip] of Object.entries({
        left: { x: left, y: top + 100, width: 5, height: 1 },
        right: { x: right - 5, y: top + 100, width: 5, height: 1 },
        top: { x: left + 200, y: top, width: 1, height: 32 },
        bottom: { x: left + 200, y: bottom - 32, width: 1, height: 32 },
      })) {
        expect(
          await countLinePixels(page, strip, isNear(focusColors[colorScheme])),
          `the thickness of the ${side} line`,
        ).toBe(2);
      }
    });
  }

  for (const width of [320, 390, 700, 1024, 1280]) {
    test(`the page doesn't scroll sideways at ${width}px, also with the row at its end`, async ({
      page,
    }) => {
      await openAt(page, { width, height: 800 });
      await row(page).evaluate((element) =>
        element.scrollTo({ left: 9999, behavior: "instant" }),
      );
      await expect
        .poll(async () => (await furthest(page)) - (await scrolled(page)))
        .toBeLessThanOrEqual(1);
      await expectNoSidewaysScroll(page);
    });
  }

  test("on a phone held sideways, the arrows and the row's end stay clear of the camera", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium can imitate it.");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAt(page, { width: 844, height: 390 });
    const devTools = await page.context().newCDPSession(page);
    await devTools.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { left: 59, right: 59 },
    });
    const rightEdge = async (part: Locator) => {
      const { x, width } = (await part.boundingBox())!;
      return Math.round(x + width);
    };
    const on = arrow(page, "Next project");
    await expect.poll(() => rightEdge(on)).toBe(844 - 59);

    await on.click();
    await expect(on).toBeDisabled();
    const upNext = projectsSection(page).getByRole("region", {
      name: "Up next",
    });
    expect(await rightEdge(upNext)).toBe(844 - 59);
  });

  test("the page doesn't scroll sideways beside a scrollbar that takes up room, as on Windows", async ({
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
      const page = await browser.newPage({ baseURL });
      for (const width of [1024, 1280]) {
        await openAt(page, { width, height: 768 });
        const { scrollbar, sideways, rowEnd } = await row(page).evaluate(
          (element) => {
            const root = document.documentElement;
            return {
              scrollbar: window.innerWidth - root.clientWidth,
              sideways: root.scrollWidth - root.clientWidth,
              rowEnd: root.clientWidth - element.getBoundingClientRect().right,
            };
          },
        );
        expect(scrollbar, "the scrollbar takes up room").toBeGreaterThan(5);
        expect(sideways).toBe(0);
        expect(rowEnd, "the row ends at the scrollbar").toBeCloseTo(0);
      }
    } finally {
      await browser.close();
    }
  });
});

test.describe("the capstone card answers", () => {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`keyboard focus with the frame round the picture only, in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await openAt(page, tablet);
      const link = card(page, capstone).getByRole("link");
      await arrow(page, "Next project").focus();
      await pressTab(page);
      await pressTab(page);
      await expect(link).toBeFocused();
      await expect(link.getByText("Read the case study")).toBeVisible();

      const isLine = isNear(focusColors[colorScheme]);
      expect(await focusFrameSides(page, link, isLine)).toEqual(onAllSides);
      // None of it runs on beside or under the words.
      const picture = (await card(page, capstone)
        .getByRole("img")
        .boundingBox())!;
      const whole = (await card(page, capstone).boundingBox())!;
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
    });
  }
});

test.describe("the Projects link reaches #projects", () => {
  for (const from of ["/", "/no-such-page"]) {
    test(`from the sidebar on ${from}`, async ({ page }) => {
      await followSectionLink(page, "sidebar", from, "Projects");
      await expectAtSection(page, "Projects", "projects");
    });

    test(`from the bottom bar on ${from}`, async ({ page }) => {
      await followSectionLink(page, "bottom bar", from, "Projects");
      await expectAtSection(page, "Projects", "projects");
    });
  }
});
