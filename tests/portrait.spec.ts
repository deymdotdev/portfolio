import { expect, test, type Page } from "@playwright/test";
import { pageColors } from "./pages";
import { pixels } from "./pixels";
import {
  desktop,
  expectNoSidewaysScroll,
  phone,
  portraitDescription,
  portraitOf,
} from "./steps";

const tablet = { width: 820, height: 1100 };
/** A computer's width, where tablets on their side are too. */
const wide = { width: 1024, height: 768 };

/** Notes the portrait's files as the page requests them, by name. */
function portraitRequests(page: Page) {
  const names: string[] = [];
  page.on("request", (request) => {
    const [, name] = request.url().match(/\/portrait\/(.+)$/) ?? [];
    if (name) names.push(name);
  });
  return names;
}

/** Waits for the photo and the whole sketch. */
async function waitUntilDrawn(page: Page) {
  await expect(portraitOf(page).locator("path").first()).toBeAttached();
  await page.waitForLoadState("networkidle");
  await waitUntilSettled(page);
}

/** Waits until nothing in the portrait moves or fades. */
async function waitUntilSettled(page: Page) {
  await expect
    .poll(() =>
      portraitOf(page).evaluate(
        (picture) => picture.getAnimations({ subtree: true }).length,
      ),
    )
    .toBe(0);
}

/** A place in the portrait's units: the picture is 280 wide and starts at y = -50. */
type Place = readonly [x: number, y: number];

/**
 * On the owner's face, on its side by the headline: if the owner faced the other
 * way, their dark hair would be there.
 */
const face: Place = [115, 60];
/** On the wall close to the owner: left of them, above them and right of them. */
const wall: Place[] = [
  [10, 220],
  [20, 130],
  [10, 80],
  [100, 10],
  [160, -5],
  [215, 70],
  [225, 110],
  [262, 160],
  [265, 220],
];

/** The average red, green and blue in a 10px square around each place. */
async function colorsAt(page: Page, places: Place[]) {
  const box = (await portraitOf(page).boundingBox())!;
  const { width, height, data } = await pixels(page, box, "css");
  const unit = box.width / 280;
  return places.map(([x, y]) => {
    const left = Math.round(x * unit) - 5;
    const top = Math.round((y + 50) * unit) - 5;
    const isInside =
      left >= 0 && top >= 0 && left + 10 <= width && top + 10 <= height;
    expect(isInside, `${x}, ${y} is inside the picture`).toBe(true);
    const sum = [0, 0, 0];
    for (let at = 0; at < 100; at++) {
      const pixel = (top + Math.floor(at / 10)) * width + left + (at % 10);
      for (const channel of [0, 1, 2])
        sum[channel] += data[pixel * 4 + channel];
    }
    return sum.map((value) => value / 100);
  });
}

/** How far the strongest color is from grey, 0 to 255. */
function strengthOf(color: number[]) {
  return Math.max(...color) - Math.min(...color);
}

/** Skin is far from grey. The black and white print has the page's hint of warmth at most. */
async function expectColor(page: Page, state: "on" | "off") {
  const onFace = expect.poll(
    async () => strengthOf((await colorsAt(page, [face]))[0]),
    "color on the face",
  );
  if (state === "on") await onFace.toBeGreaterThan(40);
  else await onFace.toBeLessThan(12);
  // The color fades in: a wall that turns too would show little of it at first.
  await waitUntilSettled(page);
  const strengths = (await colorsAt(page, wall)).map(strengthOf);
  for (const [i, place] of wall.entries()) {
    expect(
      strengths[i],
      `color on the wall at ${place.join(", ")}`,
    ).toBeLessThan(12);
  }
}

test.describe("portrait", () => {
  test("shows from 768px, as one picture with one description", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/");
    await expect(portraitOf(page)).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Mhel Gruezo" }).getByRole("img"),
    ).toHaveCount(1);

    await page.setViewportSize({ width: 767, height: 1024 });
    await expect(portraitOf(page)).toHaveCount(0);
  });

  // "Projects starts here" in the ticket (#45): where the heading ends, and the
  // top and bottom of the first picture, in px from the top of the window.
  for (const [width, height, ...wanted] of [
    [1920, 1000, 506, 538, 735],
    [1440, 900, 506, 538, 730],
    [1280, 800, 506, 538, 709],
    [1280, 580, 506, 538, 709],
    [1024, 768, 581, 598, 769],
    [820, 1100, 593, 610, 781],
    [390, 844, 563, 595, 755],
  ]) {
    test(`at ${width} × ${height}, Projects starts where it was agreed`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const projects = page.getByRole("region", { name: "Projects" });
      const heading = projects.getByRole("heading", { level: 2 });
      const picture = projects.getByRole("listitem").first().locator("img");
      const furthestOff = async () => {
        const title = (await heading.boundingBox())!;
        const image = (await picture.boundingBox())!;
        const places = [
          title.y + title.height,
          image.y,
          image.y + image.height,
        ];
        return Math.max(...places.map((y, i) => Math.abs(y - wanted[i])));
      };
      await expect.poll(furthestOff).toBeLessThanOrEqual(4);
      // And it stays so once the site's own fonts are there.
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await expect.poll(furthestOff).toBeLessThanOrEqual(4);
    });
  }

  for (const width of [768, 820, 1024, 1115, 1116, 1280, 1920]) {
    test(`at ${width}px it never reaches the words or the window's edge, and the page never scrolls sideways`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await waitUntilDrawn(page);
      await expectNoSidewaysScroll(page);

      // The whole column the words are in, also where a line ends early.
      const words = (await page
        .getByRole("heading", { level: 1 })
        .locator("..")
        .boundingBox())!;
      const strips = {
        words: { ...words, y: 0, height: 500 },
        // All of its height, where it would be cut off.
        edge: { x: width - 1, y: 0, width: 1, height: 500 },
      };
      const look = async () => [
        await pixels(page, strips.words),
        await pixels(page, strips.edge),
      ];
      const shown = await look();
      // Without the portrait, the same places must look the same.
      const picture = page.getByLabel(portraitDescription);
      await picture.evaluate((it) => (it.style.visibility = "hidden"));
      const bare = await look();
      await picture.evaluate((it) => (it.style.visibility = ""));
      for (const [i, place] of ["the words", "the window's edge"].entries()) {
        let most = 0;
        shown[i].data.forEach((value, at) => {
          most = Math.max(most, Math.abs(value - bare[i].data[at]));
        });
        expect(most, `change at ${place}, ${width}px`).toBeLessThanOrEqual(6);
      }
    });
  }

  // The portrait is largest at 1024px, and has another place there. The sketch's
  // markers are counted apart from its lines, so that they can't go missing
  // unseen. Those of the page lines could: they lie on the cards, outside this
  // picture. tests/page-lines.spec.ts checks that they are there.
  for (const [what, shown, viewport, fewest] of [
    ["line of the sketch", ".portrait-stroke", desktop, 1000],
    ["marker of the sketch", ".portrait-marker", desktop, 200],
    ["marker of the sketch", ".portrait-marker", wide, 200],
    ["page line or its marker", ".page-line, .page-marker", desktop, 200],
    ["page line or its marker", ".page-line, .page-marker", wide, 200],
  ] as const) {
    test(`at ${viewport.width}px no ${what} lies on the owner`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(viewport);
      await page.goto("/");
      await waitUntilDrawn(page);
      // Only these are left, in solid red. Their masks stay as they are.
      await page.evaluate((shown) => {
        const styles = new CSSStyleSheet();
        styles.replaceSync(`
          .portrait-photo, .portrait-veil { display: none }
          :is(.portrait-stroke, .portrait-marker, .page-line, .page-marker):not(${shown}) { display: none }
          .page-lines { opacity: 1 }
          :is(${shown}) { stroke: red; opacity: 1 }
          .portrait-marker-square { fill: red }`);
        document.adoptedStyleSheets = [styles];
      }, shown);

      // The photo's part of the page: x from -168 to 449, y from -50 to 372.
      const box = (await portraitOf(page).boundingBox())!;
      const unit = box.width / 280;
      const { width, height, data } = await pixels(
        page,
        {
          x: box.x - 168 * unit,
          y: box.y,
          width: 617 * unit,
          height: 422 * unit,
        },
        "css",
      );
      // The color version holds the owner and nothing else: it says where they are.
      const owner = await page.evaluate(
        async ([width, height, unit]) => {
          const file = await fetch("/portrait/color.webp");
          const picture = await createImageBitmap(await file.blob());
          const canvas = document.createElement("canvas");
          Object.assign(canvas, { width, height });
          const context = canvas.getContext("2d")!;
          // In its real size: the window can cut the picture off on the right.
          context.drawImage(picture, 0, 0, 617 * unit, 422 * unit);
          const { data } = context.getImageData(0, 0, width, height);
          return Array.from({ length: width * height }, (_, i) =>
            data[i * 4 + 3] === 255 ? 1 : 0,
          );
        },
        [width, height, unit],
      );
      /** Surely the owner: so are all pixels up to 2px away, where a line may end. */
      const isOwner = (at: number) =>
        [-2, -1, 0, 1, 2].every((down) =>
          [-2, -1, 0, 1, 2].every((right) => owner[at + down * width + right]),
        );
      let ownerSize = 0;
      let onOwner = 0;
      let onWall = 0;
      for (let at = 0; at < width * height; at++) {
        const isRed = data[at * 4] - data[at * 4 + 1] > 25;
        if (isOwner(at)) ownerSize++;
        if (isRed && isOwner(at)) onOwner++;
        else if (isRed) onWall++;
      }
      expect(ownerSize, "pixels of the owner").toBeGreaterThan(20_000);
      expect(onOwner, "red pixels on the owner").toBe(0);
      expect(onWall, "red pixels on the wall").toBeGreaterThan(fewest);
    });
  }

  test("with a mouse, only the owner turns to color, and back", async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.hasTouch, "Needs a mouse.");
    await page.setViewportSize(desktop);
    await page.goto("/");
    await waitUntilDrawn(page);
    await expectColor(page, "off");
    await portraitOf(page).hover();
    await expectColor(page, "on");
    await page.mouse.move(5, 5);
    await expectColor(page, "off");
  });

  for (const viewport of [tablet, wide]) {
    test(`on a touch screen at ${viewport.width}px, a tap switches the color on and off`, async ({
      page,
    }) => {
      test.skip(!test.info().project.use.hasTouch, "Needs a touch screen.");
      await page.setViewportSize(viewport);
      await page.goto("/");
      await waitUntilDrawn(page);
      await expectColor(page, "off");
      await portraitOf(page).tap();
      await expectColor(page, "on");
      await portraitOf(page).tap();
      await expectColor(page, "off");
    });
  }

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`with motion ${reducedMotion === "reduce" ? "reduced, it is complete at once" : "allowed, the sketch draws itself once"}`, async ({
      page,
    }) => {
      test.skip(!!test.info().project.use.hasTouch, "Needs a mouse.");
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize(desktop);
      // Counts what moves in the frame the sketch arrives in.
      await page.addInitScript((description) => {
        const moving: number[] = [];
        Object.assign(window, { moving });
        new MutationObserver((_, observer) => {
          const picture = document.querySelector(
            `[aria-label="${description}"]:has(path)`,
          );
          if (!picture) return;
          observer.disconnect();
          moving.push(picture.getAnimations({ subtree: true }).length);
        }).observe(document, { childList: true, subtree: true });
      }, portraitDescription);
      const requests = portraitRequests(page);
      await page.goto("/");
      const atFirst = () =>
        page.evaluate(
          () => (window as unknown as { moving: number[] }).moving[0],
        );
      await expect.poll(atFirst).toBeDefined();
      if (reducedMotion === "no-preference") {
        expect(await atFirst()).toBeGreaterThan(0);
        await waitUntilDrawn(page); // and then it stands still
        return;
      }
      expect(await atFirst()).toBe(0);

      await expect.poll(() => requests).toContain("color.webp");
      await portraitOf(page).hover();
      await expect(portraitOf(page)).toHaveAttribute("data-in-color");
      expect(
        await portraitOf(page).evaluate(
          (picture) => picture.getAnimations({ subtree: true }).length,
        ),
        "the color changes at once",
      ).toBe(0);
      await expectColor(page, "on");
    });
  }
});

test.describe("what the portrait downloads", () => {
  const shared = ["film-grain.webp", "outline.webp", "sketch.json"];

  test("nothing at phone width", async ({ page }) => {
    await page.clock.install();
    const requests = portraitRequests(page);
    await page.setViewportSize(phone);
    await page.goto("/");
    await page.clock.runFor(5000); // long past the color version's wait
    await page.waitForLoadState("networkidle");
    expect(requests).toEqual([]);
  });

  for (const [mode, other] of [
    ["light", "dark"],
    ["dark", "light"],
  ] as const) {
    test(`only the ${mode} print when the theme switch says ${mode}, on a ${other} device`, async ({
      page,
      context,
    }) => {
      await page.emulateMedia({ colorScheme: other });
      await page.setViewportSize(desktop);
      await page.goto("/");
      const firstVisit = portraitRequests(page);
      await page.getByRole("radio", { name: mode }).check();
      // Switched in the middle of a visit, the print changes too.
      await expect.poll(() => firstVisit).toContain(`${mode}.webp`);

      // A new visit in a tab of its own, so nothing of the first one is counted.
      const visit = await context.newPage();
      await visit.emulateMedia({ colorScheme: other });
      await visit.setViewportSize(desktop);
      const requests = portraitRequests(visit);
      await visit.goto("/");
      await expect(visit.locator("body")).toHaveCSS(
        "background-color",
        pageColors[mode],
      );
      await expect.poll(() => requests).toContain("color.webp");
      await visit.waitForLoadState("networkidle");
      // The print shows: the face is a middle grey, unlike the page in either mode.
      const [[brightness]] = await colorsAt(visit, [face]);
      expect(brightness).toBeGreaterThan(80);
      expect(brightness).toBeLessThan(215);
      // By name: Safari's engine asks twice whether a file it has is still good.
      expect([...new Set(requests)].sort()).toEqual(
        ["color.webp", `${mode}.webp`, ...shared].sort(),
      );
    });
  }

  test("the color version 1.2 seconds after the page has loaded, never before", async ({
    page,
  }) => {
    await page.clock.install({ time: 0 });
    const requests = portraitRequests(page);
    // The page can't finish loading while an image in its HTML is held back.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/held-back.png", async (route) => {
      await held;
      await route.fulfill({ status: 404 });
    });
    await page.route("/", async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const body = html.replace(
        "</body>",
        '<img src="/held-back.png" /></body>',
      );
      await route.fulfill({ response, body });
    });
    await page.setViewportSize(desktop);
    await page.goto("/", { waitUntil: "commit" });
    await expect.poll(() => requests).toContain("sketch.json");
    // From here, time passes only when the test says so.
    await page.clock.pauseAt(60_000);
    expect(requests).not.toContain("color.webp");

    release();
    await page.waitForLoadState("load");
    await page.clock.runFor(1100);
    expect(requests).not.toContain("color.webp");
    await page.clock.runFor(200);
    await expect.poll(() => requests).toContain("color.webp");
  });
});
