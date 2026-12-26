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
    detail: "Enforce code reviews, automated CI/CD checks, and clean releases.",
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
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await mainButton(page, "Replay all").focus();

    for (const [i, { title }] of phases.entries()) {
      await page.keyboard.press("Tab");
      await expect(phaseButton(page, title)).toBeFocused();
      const { ring, style, words, others } = await section(page)
        .getByRole("listitem")
        .evaluateAll((items: HTMLElement[], i) => {
          const edges = (element: Element) => {
            const { left, top, right, bottom } =
              element.getBoundingClientRect();
            return { left, top, right, bottom };
          };
          // The ring is drawn on the button's ::before, placed in the phase.
          const css = getComputedStyle(
            items[i].querySelector("button")!,
            "::before",
          );
          const phase = edges(items[i]);
          const out =
            parseFloat(css.outlineOffset) + parseFloat(css.outlineWidth);
          return {
            ring: {
              left: phase.left + parseFloat(css.left) - out,
              top: phase.top + parseFloat(css.top) - out,
              right: phase.right - parseFloat(css.right) + out,
              bottom: phase.bottom - parseFloat(css.bottom) + out,
            },
            style: `${css.outlineWidth} ${css.outlineStyle} ${css.outlineColor}`,
            words: [...items[i].querySelectorAll("[data-play-icon], p")].map(
              edges,
            ),
            others: items.filter((_, other) => other !== i).map(edges),
          };
        }, i);

      expect(style).toBe("2px solid rgb(96, 16, 26)");
      for (const part of words) {
        expect(ring.top).toBeLessThan(part.top);
        expect(ring.bottom).toBeGreaterThan(part.bottom);
        expect(ring.left).toBeLessThan(part.left);
        expect(ring.right).toBeGreaterThan(part.right);
      }
      for (const other of others)
        expect(
          ring.bottom <= other.top + 0.1 || ring.top >= other.bottom - 0.1,
        ).toBe(true);
      expect(ring.left).toBeGreaterThan(0);
      expect(ring.right).toBeLessThan(viewport.width);
    }
  });
}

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
    const fades = await phaseButton(page, "Plan").evaluate(
      (button: HTMLElement) => {
        button.click();
        const svg = button.closest("section")!.querySelector("[role=img]")!;
        return svg.getAnimations().length;
      },
    );
    expect(fades).toBe(reducedMotion === "reduce" ? 0 : 1);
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
