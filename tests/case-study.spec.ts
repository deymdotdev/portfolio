import { expect, test, type Page } from "@playwright/test";
import { sections } from "../src/content/site";
import { pressTab } from "./focusFrame";
import { pageColors } from "./pages";
import { expectTitlesInPlace, readPartTitles } from "./partTitles";
import { pixels } from "./pixels";
import { allScreens, screenRows } from "./screens";
import {
  expectAtSection,
  expectNoSidewaysScroll,
  followSectionLink,
  phone,
  scrollY,
} from "./steps";

const path = "/projects/ai-content-generator";
const email = "mhelgruezo@gmail.com";
const headings = [
  "Summary",
  "The problem",
  "My role",
  "What I built",
  "How the AI step works",
  "Results",
  "Tools",
  "How I’d build it today",
];

function cardLink(page: Page) {
  return page
    .getByRole("region", { name: "Projects" })
    .getByRole("article", { name: "AI Content Generator and Template Hub" })
    .getByRole("link", {
      name: "Read the case study: AI Content Generator and Template Hub",
      exact: true,
    });
}

test.describe("case study", () => {
  test("opens with the card’s title and the full title under it, then the eight parts in order", async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "AI Content Generator and Template Hub",
    );
    const fullTitle = page.getByText(
      "AI-Driven Website Content Generator and Personalized Template Selection Hub for BoydTech Design",
      { exact: true },
    );
    await expect(fullTitle).toBeVisible();
    await expect(fullTitle.getByText("BoydTech Design")).toHaveAttribute(
      "translate",
      "no",
    );
    await expect(fullTitle).toHaveCSS("font-size", "14px");
    await expect(fullTitle).toHaveCSS("color", "rgb(92, 88, 83)"); // #5C5853
    await expect(
      page.getByRole("main").getByRole("heading", { level: 2 }),
    ).toHaveText(headings);
  });

  test("“← Projects” leads to the home page’s Projects section", async ({
    page,
  }) => {
    await page.goto(path);
    await page
      .getByRole("main")
      .getByRole("link", { name: "Projects" })
      .click();

    await expect(page).toHaveURL("/#projects");
    await expect(
      page.getByRole("heading", { level: 2, name: "Projects" }),
    ).toBeInViewport();
  });

  test("ends with the email, then the footer", async ({ page }) => {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
    await expect(
      main.getByRole("button", { name: "Copy address" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });
});

/** The facts at the top of the page, as they read: each label with its value. */
function factsOf(page: Page) {
  return page
    .getByRole("main")
    .locator("dl > div")
    .evaluateAll((facts) =>
      facts.map((fact) => [
        fact.querySelector("dt")!.textContent,
        fact.querySelector("dd")!.textContent,
      ]),
    );
}

/**
 * Where the title's and the facts' words are in the window, and on how many
 * lines. Words, not boxes: a visitor sees the space between words.
 */
async function topOfPage(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page.evaluate(() => {
    const wordsOf = (element: Element) => {
      // Only the text: a range over elements would count their boxes too.
      const rects: DOMRect[] = [];
      const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        rects.push(...range.getClientRects());
      }
      return {
        left: Math.min(...rects.map(({ left }) => left)),
        right: Math.max(...rects.map(({ right }) => right)),
        top: Math.min(...rects.map(({ top }) => top)),
        bottom: Math.max(...rects.map(({ bottom }) => bottom)),
        lines: new Set(rects.map(({ bottom }) => Math.round(bottom))).size,
      };
    };
    const [role, years, status, tools] = [
      ...document.querySelectorAll("main dl > div"),
    ].map(wordsOf);
    const heading = document.querySelector("h1")!;
    // The heading and the full title under it share one column.
    const titles = heading.parentElement!;
    const facts = document.querySelector("main dl")!;
    return {
      heading: wordsOf(heading),
      titles: wordsOf(titles),
      fullTitle: wordsOf(titles.querySelector("p")!),
      // The box that the thin line is drawn across, not words.
      toolsRowEnd: facts.lastElementChild!.getBoundingClientRect().right,
      role,
      years,
      status,
      tools,
      windowWidth: document.documentElement.clientWidth,
    };
  });
}

/**
 * How strong a level line shows in an empty space, `at` a share of its length:
 * 0 is the page's color, and 1 the faint line's color. It reads the pixels.
 */
async function lineStrength(
  page: Page,
  line: { from: number; to: number },
  space: { top: number; bottom: number },
  at: number,
) {
  const y = Math.ceil(space.top);
  const { width, height, data } = await pixels(page, {
    x: Math.round(line.from + (line.to - line.from) * at),
    y,
    width: 24, // averaged, so that the page's grain doesn't count
    height: Math.floor(space.bottom) - y,
  });
  const reds = Array.from({ length: height }, (_, row) => {
    let sum = 0;
    for (let x = 0; x < width; x++) sum += data[(row * width + x) * 4];
    return sum / width;
  });
  const paper = reds.toSorted((a, b) => a - b)[Math.floor(height / 2)];
  // Red is 244 in the page's #F4F2EE and 181 in the faint line's #B5AFA5.
  return (paper - Math.min(...reds)) / (244 - 181);
}

/** An agreed distance between words, give or take the little air in their lines. */
function expectBetween(
  distance: number,
  least: number,
  most: number,
  where: string,
) {
  expect(distance, where).toBeGreaterThan(least);
  expect(distance, where).toBeLessThan(most);
}

test.describe("the facts", () => {
  test("name the role, years, status and four tools", async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await factsOf(page)).toEqual([
      ["Role", "Sole developer"],
      ["Years", "2024–2025"],
      ["Status", "Finished"],
      ["Tools", "PHP, MySQL, Bootstrap, Gemini API"],
    ]);
  });

  test("sit beside the title from 1360px, in two rows", async ({ page }) => {
    for (const width of [1360, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const {
        heading,
        titles,
        fullTitle,
        toolsRowEnd,
        role,
        years,
        status,
        tools,
        windowWidth,
      } = await topOfPage(page);
      expect(heading.lines, `heading lines at ${width}px`).toBe(2);
      // About 5rem of empty space after the heading's longest line.
      expectBetween(role.left - heading.right, 75, 81, `at ${width}px`);
      expectBetween(fullTitle.top - heading.bottom, 13, 19, `at ${width}px`); // 1rem
      // The grey line under it stays clear of the facts too.
      expect(titles.lines).toBe(4);
      expect(role.left - titles.right).toBeGreaterThan(60);
      // The thin line between the rows, from the facts to the window's edge: the
      // faint line's color, then a fade. Its end is too pale to read, so the box
      // it is drawn across has to reach the edge too.
      expect(toolsRowEnd).toBeCloseTo(windowWidth, 0);
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColors.light, // lineStrength knows the light colors
      );
      const line = { from: role.left, to: windowWidth };
      const space = { top: role.bottom, bottom: tools.top };
      const strength = (at: number) => lineStrength(page, line, space, at);
      expect(await strength(0.1), "solid at first").toBeGreaterThan(0.85);
      const middle = await strength(0.6);
      expect(middle, "fading").toBeGreaterThan(0.4);
      expect(middle, "fading").toBeLessThan(0.7);
      const late = await strength(0.85);
      expect(late, "still there near the edge").toBeGreaterThan(0.13);
      expect(late, "almost gone near the edge").toBeLessThan(0.25);
      expect(tools.lines).toBe(2);
      for (const fact of [role, years, status]) {
        expect(fact.top).toBeCloseTo(role.top, 0);
        expect(fact.top).toBeLessThan(titles.bottom);
        expect(fact.lines, "a label and its value, one line each").toBe(2);
        expect(fact.right).toBeLessThanOrEqual(windowWidth);
      }
      expect(years.left - role.right).toBeCloseTo(40, 0); // 2.5rem
      expect(status.left - years.right).toBeCloseTo(40, 0);
      expect(tools.left).toBeCloseTo(role.left, 0);
      expect(tools.top).toBeGreaterThan(role.bottom);
      expect(tools.right).toBeLessThanOrEqual(windowWidth);
      await expectNoSidewaysScroll(page);
    }
  });

  test("are one row under the title from 640 to 1359px", async ({ page }) => {
    for (const width of [640, 820, 1280, 1359]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const { heading, fullTitle, role, years, status, tools, windowWidth } =
        await topOfPage(page);
      expect(heading.lines, `at ${width}px`).toBe(width === 640 ? 2 : 1);
      expectBetween(fullTitle.top - heading.bottom, 13, 19, `at ${width}px`); // 1rem
      expectBetween(role.top - fullTitle.bottom, 45, 53, `at ${width}px`); // 3rem
      for (const fact of [years, status, tools]) {
        expect(fact.top, `at ${width}px`).toBeCloseTo(role.top, 0);
      }
      expect(years.left - role.right).toBeCloseTo(40, 0);
      expect(status.left - years.right).toBeCloseTo(40, 0);
      expect(tools.left - status.right).toBeCloseTo(40, 0);
      // At 640px there is no room for the four tools on one line.
      expect(tools.lines, `at ${width}px`).toBe(width === 640 ? 3 : 2);
      expect(tools.right).toBeLessThanOrEqual(windowWidth);
      await expectNoSidewaysScroll(page);
    }
  });

  test("are two rows on phones, closer together at 320px", async ({ page }) => {
    for (const { width, apart } of [
      { width: 390, apart: 40 },
      { width: 320, apart: 20 },
    ]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const { heading, fullTitle, role, years, status, tools, windowWidth } =
        await topOfPage(page);
      expect(heading.lines, `at ${width}px`).toBeLessThanOrEqual(2);
      expectBetween(fullTitle.top - heading.bottom, 13, 19, `at ${width}px`); // 1rem
      expectBetween(role.top - fullTitle.bottom, 37, 45, `at ${width}px`); // 2.5rem
      expect(years.top).toBeCloseTo(role.top, 0);
      expect(status.top).toBeCloseTo(role.top, 0);
      expect(years.left - role.right).toBeCloseTo(apart, 0);
      expect(status.left - years.right).toBeCloseTo(apart, 0);
      expect(status.right).toBeLessThanOrEqual(windowWidth);
      expect(tools.left).toBeCloseTo(role.left, 0);
      expect(tools.top).toBeGreaterThan(role.bottom);
      await expectNoSidewaysScroll(page);
    }
  });
});

test("the full Tools list names all eight, in two columns on phones only", async ({
  page,
}) => {
  for (const { width, columns } of [
    { width: 320, columns: 2 },
    { width: phone.width, columns: 2 },
    { width: 640, columns: 1 },
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    const items = partOf(page, "Tools").getByRole("listitem");
    // Brand names: automatic translation leaves them alone.
    await expect(
      partOf(page, "Tools").locator("ul[translate=no]"),
    ).toBeVisible();
    await expect(items).toHaveText([
      "PHP",
      "MySQL",
      "HTML",
      "CSS",
      "JavaScript",
      "Bootstrap",
      "Gemini 2.5 Flash",
      "cPanel",
    ]);
    // "Gemini 2.5 Flash" is as tall as "HTML": it stays on one line.
    const heights = await items.evaluateAll((all) =>
      all.map((item) => item.getBoundingClientRect().height),
    );
    expect(heights[6], `at ${width}px`).toBe(heights[2]);
    await expectNoSidewaysScroll(page);
    const starts = await items.evaluateAll((all) =>
      all.map((item) => Math.round(item.getBoundingClientRect().left)),
    );
    expect(new Set(starts).size, `columns at ${width}px`).toBe(columns);
  }
});

/** The part of the case study under this heading. */
function partOf(page: Page, heading: string) {
  return page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: heading, exact: true }),
  });
}

/** A row of screens, by its name. */
function rowOf(page: Page, name: string) {
  return page.getByRole("list", { name, exact: true });
}

test.describe("the rows of screens", () => {
  test("each row sits in its part, right after the words it proves, with the approved words and alt texts", async ({
    page,
  }) => {
    await page.goto(path);
    for (const { row, part, after, before, screens } of screenRows) {
      const list = partOf(page, part).getByRole("list", { name: row });
      const found = await list.getByRole("listitem").evaluateAll((items) =>
        items.map((item) => ({
          alt: item.querySelector("img")!.alt,
          file: item.querySelector("img")!.getAttribute("src"),
          words: [...item.querySelectorAll("p")].map((p) => p.textContent),
        })),
      );
      expect(found, row).toEqual(
        screens.map(({ file, title, line, alt }) => ({
          alt,
          file: `/screens/${file}-small.webp`,
          words: [title, line],
        })),
      );

      // The words just before it and just after it, in reading order.
      const text = (await partOf(page, part).textContent()) ?? "";
      const places = [after, screens[0].title, screens.at(-1)!.line, before];
      const positions = places.map((words) => text.indexOf(words));
      expect(positions, `${row}: all of it is there`).not.toContain(-1);
      expect(positions, `${row}: in this order`).toEqual(
        [...positions].sort((a, b) => a - b),
      );
    }
  });

  test("the honesty note comes after the Summary, with the approved words only", async ({
    page,
  }) => {
    await page.goto(path);
    const text = (await page.getByRole("main").textContent()) ?? "";
    const note =
      "The screens and the video on this page come from a private demo copy with made-up data. Its templates were made for the demo, and its AI drafts are real Gemini answers, saved in advance, from a newer model than the original’s.";
    const positions = ["A web platform for BoydTech", note, "The problem"].map(
      (words) => text.indexOf(words),
    );
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    // The whole paragraph, so nothing is added to it.
    await expect(page.getByText(note, { exact: true })).toBeVisible();
  });

  test("a small picture loads only as the visitor gets near it, and moves nothing", async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on("request", (request) => requested.push(request.url()));
    // The browser decides what is near, up to a few windows away. On a phone
    // the last row is further than that.
    await page.setViewportSize(phone);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForLoadState("networkidle");
    const isRequested = (file: string) =>
      requested.some((url) => url.endsWith(`/screens/${file}-small.webp`));
    expect(isRequested("11-draft-history")).toBe(false);
    const pageHeight = () =>
      page.evaluate(() => document.documentElement.scrollHeight);
    const height = await pageHeight();

    for (const { file, alt } of allScreens) {
      const picture = page.getByRole("img", { name: alt, exact: true });
      await picture.scrollIntoViewIfNeeded();
      // It loaded: a broken picture has no size of its own.
      await expect
        .poll(() =>
          picture.evaluate((image) => (image as HTMLImageElement).naturalWidth),
        )
        .toBe(720);
      expect(isRequested(file)).toBe(true);
    }
    expect(await pageHeight()).toBe(height);
  });

  test("after the last picture, half an empty frame shows from 640px, and none on phones", async ({
    page,
  }) => {
    for (const { width, shown } of [
      { width: 640, shown: 152 }, // half of the 304px picture
      { width: phone.width, shown: 0 },
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const row = rowOf(page, "Client side");
      await row.evaluate((element) =>
        element.scrollTo({ left: 9999, behavior: "instant" }),
      );
      // Hidden from screen readers, so it has no role to find it by.
      const frames = row.locator("li[aria-hidden=true]");
      await expect(frames).toHaveCount(1);
      const inView = () =>
        frames.evaluate((element) => {
          const { left, right } = element.getBoundingClientRect();
          return Math.min(right, innerWidth) - Math.max(left, 0);
        });
      await expect.poll(inView, `at ${width}px`).toBeCloseTo(shown, 0);
      for (const { row } of screenRows) {
        await expect(
          page.getByRole("button", {
            name: `Next screen: ${row}`,
            exact: true,
          }),
        ).toHaveCount(shown ? 1 : 0);
      }
      await expectNoSidewaysScroll(page);
    }
  });

  for (const [colorScheme, filter] of [
    ["light", "none"],
    ["dark", "brightness(0.86)"],
  ] as const) {
    test(`the small screens have the filter ${filter} in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColors[colorScheme],
      );
      for (const { alt } of allScreens) {
        await expect(
          page.getByRole("img", { name: alt, exact: true }),
        ).toHaveCSS("filter", filter);
      }
    });
  }
});

test.describe("the video", () => {
  const playButton = (page: Page) =>
    page.getByRole("button", {
      name: "Play video 1:14: The app at work, from a client’s answers to a first draft",
      exact: true,
    });
  const player = (page: Page) =>
    page.getByLabel(
      "The app at work, from a client’s answers to a first draft",
      {
        exact: true,
      },
    );
  const textVersion = (page: Page) =>
    partOf(page, "Summary")
      .getByRole("group")
      .filter({ hasText: "Text version" });

  /** Every address the page asks for that belongs to a video. */
  function watchVideoRequests(page: Page) {
    const requested: string[] = [];
    page.on("request", (request) => {
      const { pathname } = new URL(request.url());
      if (request.resourceType() === "media" || pathname.endsWith(".mp4")) {
        requested.push(pathname);
      }
    });
    return requested;
  }

  // Real playback is checked by hand: a test browser may lack the MP4 codec.
  for (const way of ["a click", "the keyboard"]) {
    test(`isn't requested until ${way} on the play button, then shows its controls`, async ({
      page,
    }) => {
      const requested = watchVideoRequests(page);
      await page.goto(path);
      const button = playButton(page);
      await button.scrollIntoViewIfNeeded();
      // The cover has loaded, so the page is as idle as a visitor sees it.
      const cover = partOf(page, "Summary").locator("img");
      await expect
        .poll(() =>
          cover.evaluate((it) => (it as HTMLImageElement).naturalWidth),
        )
        .toBe(1536);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("video, source")).toHaveCount(0);
      expect(requested).toEqual([]);

      if (way === "a click") {
        await button.click();
      } else {
        while (
          !(await button.evaluate((it) => it === document.activeElement))
        ) {
          await pressTab(page);
        }
        await page.keyboard.press("Enter");
      }
      await expect.poll(() => requested).toContain("/video/capstone.mp4");
      await expect(player(page)).toHaveJSProperty("controls", true);
      await expect(player(page)).toBeFocused();
      await expect(button).toHaveCount(0);
    });
  }

  test("is asked to play by the press, not only shown", async ({ page }) => {
    // Notes each call and plays nothing, so the test needs no MP4 codec.
    await page.addInitScript(() => {
      const asked: string[] = [];
      Object.assign(window, { asked });
      HTMLMediaElement.prototype.play = function () {
        asked.push(new URL(this.src).pathname);
        return Promise.resolve();
      };
    });
    const asked = () =>
      page.evaluate(() => (window as unknown as { asked: string[] }).asked);
    await page.goto(path);
    await expect(playButton(page)).toBeVisible();
    expect(await asked()).toEqual([]);
    await playButton(page).click();
    await expect(player(page)).toBeVisible();
    expect(await asked()).toEqual(["/video/capstone.mp4"]);
  });

  test("sits under the honesty note, with its text version below it, closed until a click", async ({
    page,
  }) => {
    await page.goto(path);
    const note = page.getByText("The screens and the video on this page");
    const summary = textVersion(page).getByText("Text version");
    const tops = [];
    for (const part of [
      note,
      playButton(page),
      summary,
      page.getByRole("heading", { name: "The problem" }),
    ]) {
      const { y, height } = (await part.boundingBox())!;
      tops.push(y, y + height);
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b));

    const steps = textVersion(page).locator("li");
    const sound = page.getByText(
      "The video has quiet music and soft typing and click sounds. Nobody speaks.",
      { exact: true },
    );
    await expect(steps.first()).toBeHidden();
    await expect(sound).toBeHidden();
    await summary.click();
    await expect(steps).toHaveText([
      "An app that helps plan a website. The client and all data are made up.",
      "The client, Kalmaro Paddle Tours, describes the business, then the visitors and the brand: “Calm, safe, local”. Then they send the form.",
      "The client browses the templates and picks Island Tours as a reference.",
      "The app saves the client’s answers. The developer opens the request, then Gemini writes a first draft.",
      "The developer opens Kalmaro’s request, reads the client’s answers, then reads the draft. It suggests four headlines.",
      "What happens next, outside the app: one headline, “Your Pace, Your Lagoon: Beginner-Friendly Kayaking Tours in Coron”, moves into an unfinished wireframe of a web page.",
      "From a few answers to a first draft.",
    ]);
    for (const step of await steps.all()) await expect(step).toBeVisible();
    await expect(sound).toBeVisible();
  });

  test("keeps its place, 768px wide on a desktop, before its cover loads and after the press", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    let isHeld = false;
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/video/capstone-cover.webp", async (route) => {
      isHeld = true;
      await held;
      await route.continue();
    });
    await page.goto(path);
    const sizeOf = async (control: ReturnType<typeof player>) => {
      const { width, height } = (await control.boundingBox())!;
      // Safari measures in 64ths of a pixel.
      return { width: Math.round(width), height: Math.round(height) };
    };
    const size = { width: 768, height: 432 };
    const next = page.getByRole("heading", { name: "The problem" });
    const nextTop = async () =>
      (await next.boundingBox())!.y + (await scrollY(page));
    // The browser has asked for the cover, and it isn't there yet.
    await playButton(page).scrollIntoViewIfNeeded();
    await expect.poll(() => isHeld).toBe(true);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const before = await nextTop();
    expect(await sizeOf(playButton(page))).toEqual(size);
    release();
    await expect
      .poll(() =>
        partOf(page, "Summary")
          .locator("img")
          .evaluate((it) => (it as HTMLImageElement).naturalWidth),
      )
      .toBe(1536);
    expect(await nextTop()).toBeCloseTo(before, 0);
    await playButton(page).click();
    await expect(player(page)).toBeVisible();
    expect(await sizeOf(player(page))).toEqual(size);
    expect(await nextTop()).toBeCloseTo(before, 0);
  });

  test("its text version answers hover with the block, and opens with the keyboard", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(path);
    const summary = textVersion(page).locator("summary");
    const words = summary.locator("span");
    const block = "rgb(96, 16, 26)"; // #60101A
    await expect(words).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    // Touch has no hover, so there the line has to keep its resting look.
    const canHover = await page.evaluate(
      () => matchMedia("(hover: hover)").matches,
    );
    await summary.hover();
    await expect(words).toHaveCSS(
      "background-color",
      canHover ? block : "rgba(0, 0, 0, 0)",
    );
    await page.mouse.move(0, 0);
    await expect(words).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    while (!(await summary.evaluate((it) => it === document.activeElement))) {
      await pressTab(page);
    }
    await expect(words).toHaveCSS("background-color", block);
    await expect(words).toHaveCSS("color", "rgb(244, 242, 238)"); // #F4F2EE
    await page.keyboard.press("Enter");
    await expect(textVersion(page).locator("li").first()).toBeVisible();
  });

  for (const { place, width, height, isFullScreen } of [
    { place: "a phone", ...phone, isFullScreen: true },
    {
      place: "a phone on its side",
      width: 844,
      height: 390,
      isFullScreen: true,
    },
    { place: "a tablet", width: 820, height: 1180, isFullScreen: false },
  ]) {
    test(`plays ${isFullScreen ? "full screen" : "in the page"} on ${place}`, async ({
      page,
    }) => {
      test.skip(
        test.info().project.name !== "chromium-phone",
        "Needs a touch screen, and an iPhone's own full screen can't be seen by a test.",
      );
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await playButton(page).click();
      await expect(player(page)).toBeFocused();
      const isFull = () =>
        player(page).evaluate((it) => document.fullscreenElement === it);
      if (isFullScreen) await expect.poll(isFull).toBe(true);
      else {
        // Full screen could still be on its way, so wait for one started here:
        // the browser answers them in order.
        await page.evaluate(() => document.body.requestFullscreen());
        const first = () =>
          page.evaluate(() => document.fullscreenElement?.localName);
        expect(await first()).toBe("body");
        await page.evaluate(() => document.exitFullscreen());
        expect(await isFull()).toBe(false);
      }
    });
  }

  test("leaves it to an iPhone to open it full screen", async ({ page }) => {
    await page.goto(path);
    await playButton(page).click();
    await expect(player(page)).not.toHaveAttribute("playsinline");
  });
});

test.describe("the part titles", () => {
  for (const width of [640, 820, 1280]) {
    test(`stay beside their text at ${width}px, and clear the pictures`, async ({
      page,
    }) => {
      // Short, so that the last part can reach the top of the window.
      await page.setViewportSize({ width, height: 500 });
      await page.goto(path);
      const titles = await readPartTitles(page, 40); // 2.5rem
      expectTitlesInPlace(titles, true);
      const closest = titles.flatMap(({ closest }) => closest ?? []);
      expect(closest).toHaveLength(3); // the video, and the two parts with pictures
      // The agreed distance, for all three.
      for (const space of closest) expect(space).toBeCloseTo(56, 0);
    });
  }

  test("scroll away on phones", async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto(path);
    expectTitlesInPlace(await readPartTitles(page, null), false);
  });
});

test.describe("from the capstone card", () => {
  test("opens the case study at the top, and Back returns to where the visitor was", async ({
    page,
  }) => {
    await page.goto("/");
    // Scroll down the whole home page first: the case study must not keep
    // the home page's scroll position. Then bring the link into view, as a
    // visitor scrolling back up to it would.
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await cardLink(page).scrollIntoViewIfNeeded();
    const homePosition = await scrollY(page);
    expect(homePosition).toBeGreaterThan(0);

    await cardLink(page).click();
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle(
      "AI Content Generator and Template Hub · Mhel Gruezo",
    );
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL("/");
    await expect.poll(() => scrollY(page)).toBe(homePosition);
  });
});

test.describe("section links on the case study reach the home page", () => {
  for (const { id, label } of sections) {
    test(`${label}, from the sidebar at 1280px`, async ({ page }) => {
      await followSectionLink(page, "sidebar", path, label);
      await expectAtSection(page, label, id);
    });

    test(`${label}, from the bottom bar at 390px`, async ({ page }) => {
      await followSectionLink(page, "bottom bar", path, label);
      await expectAtSection(page, label, id);
    });
  }
});
