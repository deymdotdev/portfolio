import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { pressTab } from "./focusFrame";
import { pageColors } from "./pages";
import { pixels } from "./pixels";
import {
  desktop,
  expectNoSidewaysScroll,
  phone,
  portraitOf,
  waitUntilStill,
} from "./steps";

const tablet = { width: 820, height: 1100 };
/** In the order a window could take them, up and down. The sidebar starts at 1024px, a smaller portrait at 1116px. */
const widths = [1280, 820, 768, 1920, 1116, 1115, 1024];

/** The page lines are drawing only, so they have no role or name to find them by. */
const pageLines = (page: Page) => page.locator(".page-lines");

/** Opens the home page and waits until every page line is there and still. */
async function openWithLines(page: Page) {
  await page.goto("/");
  await waitUntilDrawn(page);
}

async function waitUntilDrawn(page: Page) {
  await expect(pageLines(page).locator("path").first()).toBeAttached();
  // The drawing takes 2.5 seconds, and longer where the browser is busy.
  await expect.poll(() => movingLines(page), { timeout: 15_000 }).toBe(0);
}

function movingLines(page: Page) {
  return pageLines(page).evaluate(
    (lines) => lines.getAnimations({ subtree: true }).length,
  );
}

/**
 * How far the furthest line end or marker is from where it belongs, in px, and
 * how many corners there are. Both ways: each corner in view has a line and a
 * marker, and no line comes down to the cards anywhere else.
 */
function cornerDistances(page: Page) {
  return page.evaluate(() => {
    const row = document.querySelector("#projects ul")!;
    const rowStart = row.getBoundingClientRect().left;
    const inView = (x: number) => x >= rowStart && x < innerWidth - 4;
    const cards = [...row.querySelectorAll(".picture-frame")].map((card) =>
      card.getBoundingClientRect(),
    );
    const { top } = cards[0];
    const rights = cards.map(({ right }) => right);
    const upNext = row.querySelector(".up-next")!.getBoundingClientRect();
    // Two cards side by side share the corner of the left one, if it is in view.
    const lefts = cards
      .map(({ left }) => left)
      .filter((left) => !rights.some((x) => inView(x) && left - x === 8));
    const corners = [...lefts, ...rights, upNext.right].filter(inView);

    // A line to a corner that is out of view is on the page, but hidden.
    const isShown = (it: Element) =>
      getComputedStyle(it).visibility === "visible";
    const ends = [...document.querySelectorAll<SVGPathElement>(".page-line")]
      .filter(isShown)
      .map((line) =>
        line
          .getPointAtLength(line.getTotalLength())
          .matrixTransform(line.getScreenCTM()!),
      )
      .filter(({ y }) => Math.abs(y - top) < 3);
    const shown = [...document.querySelectorAll(".page-marker")].filter(
      isShown,
    );
    const marks = shown.map((mark) => {
      const { x, y, width, height } = mark.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });

    const nearest = (x: number, points: { x: number; y: number }[]) =>
      Math.min(...points.map((it) => Math.hypot(it.x - x, it.y - top)));
    const toCorner = (x: number) =>
      Math.min(...corners.map((corner) => Math.abs(corner - x)));
    return {
      corners: corners.length,
      furthest: Math.max(
        ...corners.flatMap((x) => [nearest(x, ends), nearest(x, marks)]),
        ...[...ends, ...marks].map(({ x }) => toCorner(x)),
      ),
    };
  });
}

async function expectLinesOnCorners(page: Page, corners: number) {
  await expect
    .poll(async () => {
      const now = await cornerDistances(page);
      // The distance itself shows in the report when it is too far.
      const furthest = now.furthest < 0.5 ? 0 : now.furthest;
      return { corners: now.corners, furthest };
    })
    .toEqual({ corners, furthest: 0 });
}

test.describe("page lines", () => {
  test("they end on the cards' corners at every width, also after the window changes size", async ({
    page,
  }) => {
    await page.setViewportSize({ width: widths[0], height: 900 });
    await openWithLines(page);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      // From 1280px, the end of Up next is in view too.
      await expectLinesOnCorners(page, width >= 1280 ? 4 : 3);
      await expectNoSidewaysScroll(page);
      expect(await movingLines(page), "lines drawn again").toBe(0);
    }
  });

  test("they still end there once the fonts have arrived and moved the cards", async ({
    page,
  }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/fonts/*", async (route) => {
      await held;
      await route.continue();
    });
    // At this width the headline gets another number of lines with the site's font.
    const isSafari = test.info().project.name.startsWith("webkit");
    await page.setViewportSize({ width: isSafari ? 820 : 800, height: 900 });
    await page.goto("/", { waitUntil: "commit" });
    await waitUntilDrawn(page);
    await expectLinesOnCorners(page, 3);
    const card = page.getByRole("region", { name: "Projects" }).locator("img");
    const before = (await card.boundingBox())!.y;
    release();
    await expect
      .poll(async () => Math.abs((await card.boundingBox())!.y - before))
      .toBeGreaterThan(5);
    await expectLinesOnCorners(page, 3);
  });

  for (const viewport of [
    { width: 768, height: 1024 },
    tablet,
    { width: 1024, height: 768 },
  ]) {
    test(`at ${viewport.width}px they follow the cards when the row scrolls, to its end and back`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await openWithLines(page);
      const row = page.getByRole("list", { name: "Projects" });
      const card = row.getByRole("listitem").first();
      const start = (await card.boundingBox())!.x;
      const next = page.getByRole("button", { name: "Next project" });
      while ((await next.getAttribute("aria-disabled")) === "false") {
        await next.click();
        await waitUntilStill(page, row);
        await expectLinesOnCorners(page, 3);
      }
      expect((await card.boundingBox())!.x).toBeLessThan(start - 50);

      const back = page.getByRole("button", { name: "Previous project" });
      while ((await back.getAttribute("aria-disabled")) === "false") {
        await back.click();
        await waitUntilStill(page, row);
      }
      expect((await card.boundingBox())!.x).toBe(start);
      await expectLinesOnCorners(page, 3);
      expect(await movingLines(page), "lines drawn again").toBe(0);
    });
  }

  test("they move with the cards in every frame while the row glides", async ({
    page,
  }) => {
    await page.setViewportSize(tablet);
    await openWithLines(page);
    // How far the nearest marker is from the first card's right corner, in each
    // frame in which that card has moved.
    await page.evaluate(() => {
      const card = document.querySelector("#projects .picture-frame")!;
      const distances: number[] = [];
      Object.assign(window, { distances });
      let last = card.getBoundingClientRect().right;
      function look() {
        const { right } = card.getBoundingClientRect();
        if (right !== last) {
          const marks = [...document.querySelectorAll(".page-marker")];
          const away = marks.map((mark) => {
            const { x, width } = mark.getBoundingClientRect();
            return Math.abs(x + width / 2 - right);
          });
          distances.push(Math.min(...away));
        }
        last = right;
      }
      // A message arrives once the frame is done, so this reads what it showed.
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = look;
      requestAnimationFrame(function frame() {
        port2.postMessage(null);
        requestAnimationFrame(frame);
      });
    });
    await page.getByRole("button", { name: "Next project" }).click();
    await waitUntilStill(page, page.getByRole("list", { name: "Projects" }));
    const distances = await page.evaluate(
      () => (window as unknown as { distances: number[] }).distances,
    );
    // Chrome tells the page of a scroll only after its first frame.
    const isSafari = test.info().project.name.startsWith("webkit");
    const followed = isSafari ? distances : distances.slice(1);
    // A busy browser shows few frames of the glide. With none, nothing is checked.
    expect(followed.length, "frames in which it moved").toBeGreaterThan(0);
    expect(Math.max(...followed)).toBeLessThan(1);
  });

  test("while the row moves, only the cards are measured, not the words", async ({
    page,
  }) => {
    await page.setViewportSize(tablet);
    await openWithLines(page);
    // Words are measured through a Range, and nothing else measures one. All
    // else counts too, but for the row, its items and their pictures: those are
    // what should be measured.
    const measured = () =>
      page.evaluate(() => {
        const { words, others } = window as unknown as Record<string, number>;
        return { words, others };
      });
    await page.evaluate(() => {
      const counter = Object.assign(window, { words: 0, others: 0 });
      const ofRange = Range.prototype.getBoundingClientRect;
      Range.prototype.getBoundingClientRect = function () {
        counter.words++;
        return ofRange.call(this);
      };
      const ofElement = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function () {
        const isCard = this.matches(
          "#projects :is(.picture-row-window > ul, .picture-row-window > ul > li, .picture-frame)",
        );
        if (!isCard) counter.others++;
        return ofElement.call(this);
      };
    });
    const row = page.getByRole("list", { name: "Projects" });
    await page.getByRole("button", { name: "Next project" }).click();
    await expect
      .poll(() => row.evaluate((it) => it.scrollLeft))
      .toBeGreaterThan(50);
    await waitUntilStill(page, row);
    // Before the corners are checked, because that check measures the markers.
    expect(await measured()).toEqual({ words: 0, others: 0 });
    await expectLinesOnCorners(page, 3);
    // The counts work: another window size measures all of it again.
    await page.setViewportSize({ width: 900, height: 1100 });
    await expect.poll(async () => (await measured()).words).toBeGreaterThan(0);
    expect((await measured()).others).toBeGreaterThan(0);
  });

  test("a line never draws itself again when the row moves during the drawing", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.addInitScript(() => {
      // The drawing is held until the row is back, however slow the browser is.
      // And the row can rest between two cards, as under a finger that holds it.
      const styles = new CSSStyleSheet();
      styles.replaceSync(`
        :root:not([data-go]) :is(.page-line, .page-marker) { animation-play-state: paused }
        #projects ul { scroll-snap-type: none !important }`);
      document.adoptedStyleSheets = [styles];
      // Counts each drawing that starts after the frame the lines arrive in.
      const counter = Object.assign(window, { lateDrawings: 0 });
      new MutationObserver((_, observer) => {
        const lines = document.querySelector(".page-lines:has(path)");
        if (!lines) return;
        observer.disconnect();
        const seen = new Set(lines.getAnimations({ subtree: true }));
        requestAnimationFrame(function look() {
          for (const drawing of lines.getAnimations({ subtree: true })) {
            if (!seen.has(drawing)) counter.lateDrawings++;
            seen.add(drawing);
          }
          requestAnimationFrame(look);
        });
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/");
    await expect(pageLines(page).locator("path").first()).toBeAttached();
    // Halfway, the first corner has left and the last one isn't there yet. By
    // script, because not every test browser can drag with a finger.
    const row = page.getByRole("list", { name: "Projects" });
    async function moveHalfwayAndBack() {
      await row.evaluate((it) =>
        it.scrollTo({ left: 80, behavior: "instant" }),
      );
      await expectLinesOnCorners(page, 2);
      await row.evaluate((it) => it.scrollTo({ left: 0, behavior: "instant" }));
      await expectLinesOnCorners(page, 3);
    }

    await moveHalfwayAndBack();
    expect(await movingLines(page), "still drawing").toBeGreaterThan(0);
    await page.evaluate(() =>
      document.documentElement.setAttribute("data-go", ""),
    );
    await waitUntilDrawn(page);
    // And once more when all is drawn.
    await moveHalfwayAndBack();
    const lateDrawings = await page.evaluate(
      () => (window as unknown as { lateDrawings: number }).lateDrawings,
    );
    expect(lateDrawings).toBe(0);
  });

  // The markers are left out: they lie on a card's corner on purpose. So are the
  // sidebar's words: only the last, almost invisible bit of a line comes near them.
  // On a tablet, lines run through the status facts. On a computer, none runs
  // through the middle of a word, so a missing fade wouldn't show there.
  for (const [viewport, title] of [
    [tablet, "they fade around words and cross no card"],
    [desktop, "they cross no card"],
  ] as const) {
    test(`at ${viewport.width}px ${title}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(viewport);
      await openWithLines(page);
      // Where a line could show, in px from the top left of the page.
      const { words, cards } = await page.evaluate(() => {
        const frames = [
          ...document.querySelectorAll("#projects .picture-frame"),
        ];
        const cards = frames.map((it) => it.getBoundingClientRect().toJSON());
        const words = [...document.querySelectorAll("main :is(h1, h2, p, li)")]
          .map((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return range.getBoundingClientRect().toJSON();
          })
          .filter(({ width, top }) => width > 0 && top < cards[0].top);
        return { words, cards };
      });
      expect(words.length).toBeGreaterThanOrEqual(4);
      // Only the lines are left, in red. How strong each one is stays as it is.
      await page.evaluate(() => {
        const styles = new CSSStyleSheet();
        styles.replaceSync(`
          body::before, .bottom-bar, .page-marker { display: none }
          .portrait-picture { visibility: hidden }
          main :not(svg, svg *), main ::before, main ::after {
            color: transparent !important; background: none !important;
            border-color: transparent !important; outline-color: transparent !important }
          main img, main button { opacity: 0 }
          .page-lines { opacity: 1; color: red }`);
        document.adoptedStyleSheets = [styles];
      });
      const shot = await pixels(page, { x: 0, y: 0, ...viewport }, "css");
      /** The strongest red in a part of the page, from 0 to 1. */
      const strongest = (
        left: number,
        top: number,
        right: number,
        bottom: number,
      ) => {
        let most = 0;
        for (let y = Math.ceil(top); y < bottom; y++)
          for (let x = Math.ceil(left); x < right; x++) {
            const at = (y * shot.width + x) * 4;
            most = Math.max(most, shot.data[at] - shot.data[at + 1]);
          }
        return most / 255;
      };
      expect(strongest(0, 0, viewport.width, cards[0].top)).toBeGreaterThan(
        0.5,
      );
      for (const { left, right, top, bottom } of words) {
        const middle = (top + bottom) / 2;
        expect(
          strongest(left, middle - 2, right, middle + 2),
          `line through the words at ${left}, ${top}`,
        ).toBeLessThan(0.15);
      }
      for (const { left, right, top, bottom } of cards) {
        expect(
          strongest(left, top + 1, Math.min(right, viewport.width), bottom),
          "line on a card",
        ).toBeLessThan(0.02);
      }
    });
  }

  for (const [mode, color, opacity] of [
    ["light", "rgb(58, 55, 51)", "0.14"], // #3A3733
    ["dark", "rgb(165, 162, 155)", "0.105"], // #A5A29B
  ] as const) {
    test(`in ${mode} mode they have their color and strength, screen readers skip them, and axe is clean`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.setViewportSize(desktop);
      await openWithLines(page);
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        pageColors[mode],
      );
      await expect(pageLines(page)).toHaveCSS("color", color);
      await expect(pageLines(page)).toHaveCSS("opacity", opacity);
      await expect(pageLines(page)).toHaveAttribute("aria-hidden", "true");
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }

  test("they never take a click or keyboard focus", async ({ page }) => {
    await page.setViewportSize(desktop);
    await openWithLines(page);
    const hits = await page.evaluate(() => {
      const lines = document.querySelector(".page-lines")!;
      const all = [...lines.querySelectorAll<SVGPathElement>(".page-line")];
      let points = 0;
      let taken = 0;
      for (const line of all) {
        for (let share = 0.05; share < 1; share += 0.05) {
          const { x, y } = line
            .getPointAtLength(line.getTotalLength() * share)
            .matrixTransform(line.getScreenCTM()!);
          const hit = document.elementFromPoint(x, y);
          if (!hit) continue;
          points++;
          if (lines.contains(hit)) taken++;
        }
      }
      return { points, taken };
    });
    expect(hits.points).toBeGreaterThan(500);
    expect(hits.taken).toBe(0);

    // From the name to the first card, with no stop in the lines.
    const main = page.getByRole("main");
    // Keyboard focus starts where the visitor last clicked.
    await main.getByRole("heading", { level: 1 }).click();
    await pressTab(page);
    await expect(main.getByRole("link", { name: "Email me" })).toBeFocused();
    await pressTab(page);
    await expect(main.getByRole("link", { name: /^Resume/ })).toBeFocused();
    await pressTab(page);
    await expect(
      main.getByRole("link", { name: /^Read the case study/ }),
    ).toBeFocused();
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`with motion ${reducedMotion === "reduce" ? "reduced, they are simply there" : "allowed, they draw once, in about 2.5 seconds"}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize(desktop);
      // Notes what moves in the frame the lines arrive in, and when it all ends.
      await page.addInitScript(() => {
        new MutationObserver((_, observer) => {
          const lines = document.querySelector(".page-lines:has(path)");
          if (!lines) return;
          observer.disconnect();
          const ends = lines
            .getAnimations({ subtree: true })
            .map((it) => Number(it.effect!.getComputedTiming().endTime));
          Object.assign(window, { ends });
        }).observe(document, { childList: true, subtree: true });
      });
      await page.goto("/");
      const ends = () =>
        page.evaluate(() => (window as unknown as { ends?: number[] }).ends);
      await expect.poll(ends).toBeDefined();
      if (reducedMotion === "reduce") {
        expect(await ends()).toEqual([]);
      } else {
        expect(Math.max(...(await ends())!)).toBeGreaterThan(2300);
        expect(Math.max(...(await ends())!)).toBeLessThan(2700);
      }
      await waitUntilDrawn(page);
    });
  }

  test("there are none below 768px", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openWithLines(page);
    for (const width of [767, phone.width]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(portraitOf(page)).toHaveCount(0);
      await expect(pageLines(page)).toHaveCount(0);
    }
  });
});
