import { expect, test, type Page } from "@playwright/test";
import { collectPolicyViolations } from "./policyViolations";

const phases = [
  {
    title: "Discover",
    lead: "Understand the goal before starting.",
    detail: "Clarify requirements, constraints, and edge cases early.",
  },
  {
    title: "Plan",
    lead: "Create a clear, predictable roadmap.",
    detail:
      "Write specs, structure components, and define acceptance criteria.",
  },
  {
    title: "Build",
    lead: "Turn ideas into reliable, working software.",
    detail:
      "Pair modern front-end architecture with AI agents and strict testing.",
  },
  {
    title: "Ship",
    lead: "Launch smoothly, ready for real users.",
    detail:
      "Review every change, pass automated checks, and publish clean releases.",
  },
];
const intro =
  "Great software comes from clarity and structure, not guesswork. I take every feature from idea to production in four focused stages, pairing modern front-end craft with AI workflows and strict verification.";

const phone = { width: 390, height: 844 };
const smallPhone = { width: 320, height: 640 };
const desktop = { width: 1280, height: 800 };

function section(page: Page) {
  return page.getByRole("region", { name: "How I work", exact: true });
}
function drawing(page: Page) {
  return section(page).getByRole("img", { name: /drawing board/ });
}
/** The main button. Its words say what the drawing is doing. */
function mainButton(page: Page, name: "Play all" | "Pause" | "Replay all") {
  return section(page).getByRole("button", { name, exact: true });
}
function phaseButton(page: Page, title: string) {
  return section(page).getByRole("button", {
    name: `${title}: play this phase`,
    exact: true,
  });
}
/**
 * Opens the home page with its clock stopped. The drawing then plays only when
 * a test moves the clock, so a slow computer can't change the result.
 */
async function openWithStoppedClock(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto("/");
  await expect(drawing(page)).toBeAttached();
  await page.clock.pauseAt(60_000);
}
/** Does the drawing look different half a second later? */
async function drawingMoves(page: Page) {
  const look = () => drawing(page).screenshot({ animations: "disabled" });
  const before = await look();
  await page.clock.runFor(500);
  return !before.equals(await look());
}

/** The pixels of a screenshot, as red, green, blue and alpha from 0 to 255. */
async function pixels(page: Page, clip: Box, scale?: "css") {
  const image = await page.screenshot({ clip, scale });
  const { width, height, text } = await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const { width, height } = bitmap;
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    // As text, because a list of millions of numbers is slow to hand over.
    const reader = new FileReader();
    reader.readAsDataURL(new Blob([data]));
    await new Promise((resolve) => (reader.onload = resolve));
    const text = (reader.result as string).split(",")[1];
    return { width, height, text };
  }, image.toString("base64"));
  return { width, height, data: Buffer.from(text, "base64") };
}
interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

test.describe("How I work", () => {
  test("has the heading How I work, the id how-i-work and the intro", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(section(page)).toHaveAttribute("id", "how-i-work");
    await expect(
      section(page).getByRole("heading", { level: 2, name: "How I work" }),
    ).toBeVisible();
    await expect(section(page).getByText(intro, { exact: true })).toBeVisible();
  });

  test("shows the four phases in order, with their exact words", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(section(page).getByRole("listitem")).toHaveText(
      phases.map(({ title, lead, detail }) => `${title}${lead}${detail}`),
    );
  });
});

// Under reduced motion only a press plays the drawing, so autoplay can't mix in.
test.describe("with reduced motion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWithStoppedClock(page);
    await drawing(page).scrollIntoViewIfNeeded();
  });

  test("the finished drawing stays still until a button is pressed", async ({
    page,
  }) => {
    await expect(mainButton(page, "Replay all")).toBeVisible();
    await expect(section(page).locator("[aria-current]")).toHaveCount(0);
    expect(await drawingMoves(page)).toBe(false);

    await mainButton(page, "Replay all").click();
    await expect(mainButton(page, "Pause")).toBeVisible();
    expect(await drawingMoves(page)).toBe(true);
  });

  test("a phase plays and stops at its end, and plays again when pressed again", async ({
    page,
  }) => {
    for (let press = 0; press < 2; press++) {
      await phaseButton(page, "Plan").click();
      expect(await drawingMoves(page)).toBe(true);

      // Plan takes 3.3 seconds. A phase in the middle shows that it starts at
      // its own beginning and doesn't run on into Build.
      await page.clock.runFor(2500);
      await expect(mainButton(page, "Pause")).toBeVisible();
      await page.clock.runFor(500);
      await expect(mainButton(page, "Play all")).toBeVisible();
      expect(await drawingMoves(page)).toBe(false);
    }
  });

  test("pressing a phase midway restarts it", async ({ page }) => {
    await phaseButton(page, "Discover").click();
    await page.clock.runFor(2000);
    await phaseButton(page, "Discover").click();

    // Without a restart, it would have ended 1.8 seconds after this press.
    await page.clock.runFor(3000);
    await expect(mainButton(page, "Pause")).toBeVisible();
    await page.clock.runFor(1000);
    await expect(mainButton(page, "Play all")).toBeVisible();
  });

  test("every button works with the keyboard", async ({ page }) => {
    await mainButton(page, "Replay all").focus();
    await page.keyboard.press("Enter");
    await expect(mainButton(page, "Pause")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(mainButton(page, "Play all")).toBeFocused();

    for (const { title } of phases) {
      await page.keyboard.press("Tab");
      await expect(phaseButton(page, title)).toBeFocused();
      await page.keyboard.press("Space");
      await expect(mainButton(page, "Pause")).toBeVisible();
      await expect(phaseButton(page, title)).toHaveAttribute(
        "aria-current",
        "true",
      );
    }
  });
});

test("plays once by itself when it comes into view, and never breaks the security policy", async ({
  page,
}) => {
  test.slow(); // 13 seconds of drawing, every frame of it
  // No screenshots here: in WebKit, Playwright adds an inline style to take
  // one, which the policy rightly reports.
  const violations = await collectPolicyViolations(page);
  await openWithStoppedClock(page);

  await expect(mainButton(page, "Play all")).toBeVisible();
  await drawing(page).scrollIntoViewIfNeeded();
  await expect(mainButton(page, "Pause")).toBeVisible();
  await page.clock.runFor(12_500);
  await expect(mainButton(page, "Pause")).toBeVisible();
  await page.clock.runFor(1500);
  await expect(mainButton(page, "Replay all")).toBeVisible();

  // Out of view and back: it doesn't play again.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(drawing(page)).not.toBeInViewport();
  await drawing(page).scrollIntoViewIfNeeded();
  await expect(drawing(page)).toBeInViewport({ ratio: 0.5 });
  await page.clock.runFor(100);
  await expect(mainButton(page, "Replay all")).toBeVisible();
  expect(await violations()).toEqual([]);
});

test("a phase's title turns the hover-text color on hover and keyboard focus, with no underline", async ({
  page,
}) => {
  test.skip(!!test.info().project.use.hasTouch, "touch has no hover");
  const hoverText = { light: "rgb(96, 16, 26)", dark: "rgb(233, 231, 227)" };
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/");
    const plan = phaseButton(page, "Plan");
    const expectHoverText = async () => {
      await expect(plan).toHaveCSS("color", hoverText[scheme]);
      await expect(plan).toHaveCSS("text-decoration-line", "none");
    };
    await plan.hover();
    await expectHoverText();

    await page.mouse.move(0, 0);
    await phaseButton(page, "Discover").focus();
    await page.keyboard.press("Tab");
    await expectHoverText();
    // Still focused after a press, so it keeps the color.
    await page.keyboard.press("Enter");
    await expectHoverText();
  }
});

for (const viewport of [desktop, phone]) {
  test(`at ${viewport.width}px the keyboard focus ring surrounds the whole phase, clear of the others and the window's edges`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");
    await mainButton(page, "Replay all").focus();
    const items = section(page).getByRole("listitem");

    for (const [i, { title }] of phases.entries()) {
      await page.keyboard.press("Tab");
      await expect(phaseButton(page, title)).toBeFocused();
      await items
        .nth(i)
        .evaluate((item) =>
          item.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      const phase = (await items.nth(i).boundingBox())!;
      const ring = await findRing(page, phase);

      // All the way round the phase's words and icon.
      expect(ring.left).toBeLessThan(phase.x);
      expect(ring.right).toBeGreaterThan(phase.x + phase.width);
      const words = await items.nth(i).evaluate((item) => {
        const range = document.createRange();
        const texts = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        const edges = [];
        while (texts.nextNode()) {
          range.selectNodeContents(texts.currentNode);
          const { top, bottom } = range.getBoundingClientRect();
          edges.push({ top, bottom });
        }
        return edges;
      });
      expect(words).toHaveLength(3); // title, lead and detail
      for (const { top, bottom } of words) {
        expect(ring.top).toBeLessThan(top);
        expect(ring.bottom).toBeGreaterThan(bottom);
      }
      // Not over the phases above and below it, give or take 2px of rounding.
      if (i > 0) {
        const above = (await items.nth(i - 1).boundingBox())!;
        expect(ring.top).toBeGreaterThan(above.y + above.height - 2);
      }
      if (i < phases.length - 1) {
        const below = (await items.nth(i + 1).boundingBox())!;
        expect(ring.bottom).toBeLessThan(below.y + 2);
      }
      expect(ring.left).toBeGreaterThan(0);
      expect(ring.right).toBeLessThan(viewport.width);
    }
  });
}

/** Finds the ring in a picture of a phase: the box that the accent color draws around it. */
async function findRing(page: Page, phase: Box) {
  const room = 12;
  const clip = {
    x: phase.x - room,
    y: phase.y - room,
    width: phase.width + 2 * room,
    height: phase.height + 2 * room,
  };
  const { width, height, data } = await pixels(page, clip);
  const isAccent = (x: number, y: number) =>
    [96, 16, 26].every(
      (value, channel) =>
        Math.abs(data[(y * width + x) * 4 + channel] - value) < 40,
    );
  const rows = [...Array(height).keys()];
  const columns = [...Array(width).keys()];
  // A side of the ring is a line of accent color along most of the picture.
  // The accent in the title and the icon is far shorter.
  const across = rows.filter(
    (y) => columns.filter((x) => isAccent(x, y)).length > width * 0.8,
  );
  const down = columns.filter(
    (x) => rows.filter((y) => isAccent(x, y)).length > height * 0.6,
  );
  const scale = width / clip.width;
  expect(across.length, "the ring's top and bottom").toBeGreaterThan(1);
  expect(down.length, "the ring's left and right").toBeGreaterThan(1);
  return {
    left: clip.x + down[0] / scale,
    right: clip.x + (down[down.length - 1] + 1) / scale,
    top: clip.y + across[0] / scale,
    bottom: clip.y + (across[across.length - 1] + 1) / scale,
  };
}

/**
 * A spot on each phase's part of the finished drawing, as fractions of its
 * size: a note, the tracing's top edge, the plan on the board, the page.
 */
const spots = {
  Discover: { x: 0.73, y: 0.66, width: 0.06, height: 0.07 },
  Plan: { x: 0.46, y: 0.155, width: 0.12, height: 0.03 },
  Build: { x: 0.3, y: 0.62, width: 0.3, height: 0.08 },
  Ship: { x: 0.3, y: 0.3, width: 0.4, height: 0.2 },
};
type Title = keyof typeof spots;
const titles = Object.keys(spots) as Title[];

for (const title of titles)
  test(`clicking ${title}'s part of the drawing plays ${title}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWithStoppedClock(page);
    await drawing(page).scrollIntoViewIfNeeded();
    const { width, height } = (await drawing(page).boundingBox())!;
    const spot = spots[title];
    await drawing(page).click({
      position: {
        x: (spot.x + spot.width / 2) * width,
        y: (spot.y + spot.height / 2) * height,
      },
    });
    await expect(mainButton(page, "Pause")).toBeVisible();
    await expect(phaseButton(page, title)).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(await drawingMoves(page)).toBe(true);
  });

test.describe("pointing at a phase", () => {
  test.use({ viewport: desktop, colorScheme: "light" });
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWithStoppedClock(page);
    // Puts the whole section in the window, so nothing scrolls below.
    await section(page).evaluate((element) =>
      element.scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await page.mouse.move(0, 0);
  });

  /** How dark each phase's part of the drawing looks, and the line that joins it to the phase. */
  async function look(page: Page) {
    const figure = (await drawing(page).boundingBox())!;
    // One picture of the whole window, one pixel to a CSS pixel.
    const window = { x: 0, y: 0, ...desktop };
    const { width, data } = await pixels(page, window, "css");
    const darkness = (box: Box) => {
      let light = 0;
      let count = 0;
      for (let y = Math.round(box.y); y < box.y + box.height; y++)
        for (let x = Math.round(box.x); x < box.x + box.width; x++) {
          const i = (y * width + x) * 4;
          light += (data[i] + data[i + 1] + data[i + 2]) / 3;
          count++;
        }
      return 255 - light / count;
    };
    const looks = {} as Record<Title, { part: number; line: number }>;
    for (const [i, title] of titles.entries()) {
      const spot = spots[title];
      const phase = (await section(page)
        .getByRole("listitem")
        .nth(i)
        .boundingBox())!;
      looks[title] = {
        part: darkness({
          x: figure.x + spot.x * figure.width,
          y: figure.y + spot.y * figure.height,
          width: spot.width * figure.width,
          height: spot.height * figure.height,
        }),
        // The gap between the drawing and the phase, clear of the focus ring.
        line: darkness({
          x: phase.x - 16,
          y: phase.y,
          width: 10,
          height: 44,
        }),
      };
    }
    return looks;
  }
  type Looks = Awaited<ReturnType<typeof look>>;

  /** `title` keeps its ink and its line gets darker. The other parts are paler than at rest. */
  function expectHighlight(
    now: Looks,
    rest: Looks,
    title: Title,
    others = titles.filter((other) => other !== title),
  ) {
    // Neighbors' lines at the edge of a spot can take a little of its ink.
    expect(now[title].part).toBeGreaterThan(rest[title].part * 0.93);
    expect(now[title].line).toBeGreaterThan(rest[title].line + 0.5);
    for (const other of others) {
      expect(now[other].part, other).toBeLessThan(rest[other].part * 0.85);
      expect(now[other].line, other).toBeCloseTo(rest[other].line, 0);
    }
  }

  test("hovering a phase keeps its part strong and fades the others back", async ({
    page,
  }) => {
    const rest = await look(page);
    for (const title of titles) {
      await phaseButton(page, title).hover();
      expectHighlight(await look(page), rest, title);
    }
    await page.mouse.move(0, 0);
    const after = await look(page);
    for (const title of titles) {
      expect(after[title].part, title).toBeCloseTo(rest[title].part, 0);
      expect(after[title].line, title).toBeCloseTo(rest[title].line, 0);
    }
  });

  test("keyboard focus does the same", async ({ page }) => {
    const rest = await look(page);
    await mainButton(page, "Replay all").focus();
    for (const title of titles) {
      await page.keyboard.press("Tab");
      await expect(phaseButton(page, title)).toBeFocused();
      expectHighlight(await look(page), rest, title);
    }
  });

  for (const { title, drawnBefore } of [
    { title: "Plan", drawnBefore: ["Discover"] },
    { title: "Ship", drawnBefore: ["Discover", "Plan", "Build"] },
  ] as { title: Title; drawnBefore: Title[] }[])
    test(`after a key press has played ${title}, its keyboard focus highlights it again`, async ({
      page,
    }) => {
      await mainButton(page, "Replay all").focus();
      for (let i = 0; i <= titles.indexOf(title); i++)
        await page.keyboard.press("Tab");
      await expect(phaseButton(page, title)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(mainButton(page, "Pause")).toBeVisible();
      await page.clock.runFor(3500); // the longer of the two is 3.3 seconds
      await expect(mainButton(page, "Pause")).toHaveCount(0);

      await expect(phaseButton(page, title)).toBeFocused();
      const highlighted = await look(page);
      // Nothing is highlighted once the focus moves to the main button.
      await section(page).getByRole("button").first().focus();
      const rest = await look(page);
      expectHighlight(highlighted, rest, title, drawnBefore);
    });
});

test.describe("bringing the drawing into view", () => {
  test.use({ viewport: phone });

  const drawingTop = async (page: Page) =>
    Math.round((await drawing(page).boundingBox())!.y);
  const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
  /** Puts Ship at the top of the window, so the drawing is off screen above it. */
  async function scrollToShip(page: Page) {
    await phaseButton(page, "Ship").evaluate((button) =>
      button.scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await expect(drawing(page)).not.toBeInViewport();
  }

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`tapping Ship while the drawing is off screen scrolls to it and plays Ship (reduced motion: ${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openWithStoppedClock(page);
      await scrollToShip(page);
      // Notes the place right after the press is handled: only an instant
      // scroll has already arrived by then.
      await page.evaluate(() =>
        document.addEventListener(
          "click",
          () =>
            (document.body.dataset.placeAfterPress = String(window.scrollY)),
          { once: true },
        ),
      );
      const start = await scrollY(page);
      const ship = phaseButton(page, "Ship");
      await ship.click();
      const placeAfterPress = Number(
        await page.locator("body").getAttribute("data-place-after-press"),
      );
      expect(placeAfterPress < start).toBe(reducedMotion === "reduce");

      // Just into view: right under the fixed top bar, which is 56px high,
      // with 24px of room.
      await expect.poll(() => drawingTop(page)).toBe(80);
      await expect(ship).toHaveAttribute("aria-current", "true");
      await expect(mainButton(page, "Pause")).toBeVisible();
      await page.clock.runFor(300);
      expect(await drawingMoves(page)).toBe(true);

      // Ship takes 2.9 seconds, then it has just finished.
      await page.clock.runFor(3000);
      await expect(mainButton(page, "Replay all")).toBeVisible();
      await expect(ship).toHaveAttribute("aria-current", "true");
    });
  }

  test("tapping a phase brings a cut-off drawing fully into view, and then doesn't scroll again", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWithStoppedClock(page);
    // Leaves only the lower half of the drawing in view.
    await drawing(page).evaluate((svg) => {
      const { top, height } = svg.getBoundingClientRect();
      window.scrollBy({ top: top + height / 2, behavior: "instant" });
    });
    expect(await drawingTop(page)).toBeLessThan(0);
    await phaseButton(page, "Discover").click();
    await expect.poll(() => drawingTop(page)).toBe(80);

    // All of it is in view now, further down than a scroll would put it.
    await page.evaluate(() =>
      window.scrollBy({ top: -60, behavior: "instant" }),
    );
    await phaseButton(page, "Discover").click();
    await expect(mainButton(page, "Pause")).toBeVisible();
    expect(await drawingTop(page)).toBe(140);
  });

  test("tapping Replay all or Play all scrolls to the drawing, and tapping Pause doesn't", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWithStoppedClock(page);
    /** Puts the main button low in the window, so the drawing is cut off below it. */
    const cutOff = async () => {
      await section(page)
        .getByRole("button")
        .first()
        .evaluate((button) => {
          const { bottom } = button.getBoundingClientRect();
          window.scrollBy({
            top: bottom - window.innerHeight + 200,
            behavior: "instant",
          });
        });
      await expect(drawing(page)).not.toBeInViewport({ ratio: 0.5 });
    };

    await cutOff();
    await mainButton(page, "Replay all").click();
    await expect(drawing(page)).toBeInViewport({ ratio: 0.99 });
    await expect(mainButton(page, "Pause")).toBeVisible();

    await cutOff();
    const before = await scrollY(page);
    await mainButton(page, "Pause").click();
    await expect(mainButton(page, "Play all")).toBeVisible();
    expect(await scrollY(page)).toBe(before);

    await mainButton(page, "Play all").click();
    await expect(drawing(page)).toBeInViewport({ ratio: 0.99 });
  });

  test("a keyboard press never scrolls, so the focused button stays in view", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWithStoppedClock(page);
    const press = async (
      button: ReturnType<typeof phaseButton>,
      key: string,
    ) => {
      const before = await scrollY(page);
      await button.focus();
      await page.keyboard.press(key);
      await expect(mainButton(page, "Pause")).toHaveCount(1);
      expect(await scrollY(page)).toBe(before);
      await expect(button).toBeInViewport();
    };

    await scrollToShip(page);
    await press(phaseButton(page, "Ship"), "Enter");
    await press(phaseButton(page, "Ship"), "Space");

    // The main button at the bottom of the window, the drawing below it.
    await page.reload();
    const main = section(page).getByRole("button").first();
    await main.evaluate((button) =>
      button.scrollIntoView({ block: "end", behavior: "instant" }),
    );
    await expect(drawing(page)).not.toBeInViewport();
    await press(main, "Enter");
  });
});

test("the drawing fades briefly after a press, but not under reduced motion", async ({
  page,
}) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    await drawing(page).scrollIntoViewIfNeeded();
    // The fade is over in a quarter of a second, so this reads how see-through
    // the drawing is at the press itself, not in a later screenshot.
    const atPress = drawing(page).evaluate(
      (element) =>
        new Promise<number>((resolve) =>
          document.addEventListener(
            "click",
            () => resolve(Number(getComputedStyle(element).opacity)),
            { once: true },
          ),
        ),
    );
    await phaseButton(page, "Plan").click();
    if (reducedMotion === "reduce") expect(await atPress).toBe(1);
    else expect(await atPress).toBeLessThan(0.5);
    await expect(drawing(page)).toHaveCSS("opacity", "1");
  }
});

test.describe("layout", () => {
  async function boxes(page: Page) {
    const list = section(page).getByRole("list");
    return {
      drawing: (await drawing(page).boundingBox())!,
      phases: (await list.boundingBox())!,
    };
  }

  test("at 1280px the phases are beside the drawing", async ({ page }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    const { drawing, phases } = await boxes(page);
    expect(phases.x).toBeGreaterThanOrEqual(drawing.x + drawing.width);
    expect(phases.y).toBeLessThan(drawing.y + drawing.height);
  });

  // Two columns start where the section is about 592px wide. At these windows
  // it is 580px and 620px.
  for (const { width, columns } of [
    { width: 660, columns: 1 },
    { width: 700, columns: 2 },
  ])
    test(`at ${width}px the phases are under the drawing, in ${columns === 1 ? "one column" : "two columns"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const { drawing, phases } = await boxes(page);
      expect(phases.y).toBeGreaterThanOrEqual(drawing.y + drawing.height);

      const items = await section(page).getByRole("listitem").all();
      const [discover, plan, build, ship] = await Promise.all(
        items.map(async (item) => (await item.boundingBox())!),
      );
      if (columns === 1) {
        expect(plan.x).toBe(discover.x);
        expect(plan.y).toBeGreaterThanOrEqual(discover.y + discover.height);
        return;
      }
      // Discover and Plan side by side, Build and Ship under them.
      for (const [left, right] of [
        [discover, plan],
        [build, ship],
      ]) {
        expect(right.y).toBe(left.y);
        expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
      }
      expect(build.x).toBe(discover.x);
      expect(build.y).toBeGreaterThanOrEqual(discover.y + discover.height);
    });

  for (const viewport of [phone, smallPhone]) {
    test(`at ${viewport.width}px the phases are under the drawing, and the page doesn't scroll sideways`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const { drawing, phases } = await boxes(page);
      expect(phases.y).toBeGreaterThanOrEqual(drawing.y + drawing.height);

      // At once: the site scrolls smoothly, and would still be at 0 below.
      await page.evaluate(() =>
        window.scrollTo({ left: 500, behavior: "instant" }),
      );
      expect(await page.evaluate(() => window.scrollX)).toBe(0);
    });
  }
});

test.describe("the How I work link reaches the section", () => {
  test("from the sidebar", async ({ page }) => {
    await page.setViewportSize(desktop);
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Sections" })
      .getByRole("link", { name: "How I work" })
      .click();
    await expectAtSection(page);
  });

  test("from the menu", async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .locator("#menu")
      .getByRole("link", { name: "How I work" })
      .click();
    await expectAtSection(page);
  });
});

async function expectAtSection(page: Page) {
  await expect(page).toHaveURL("/#how-i-work");
  await expect(section(page)).toBeFocused();
  await expect(
    section(page).getByRole("heading", { level: 2, name: "How I work" }),
  ).toBeInViewport();
}
