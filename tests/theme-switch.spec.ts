import { expect, test, type Page } from "@playwright/test";
import { pageColors, pages } from "./pages";
import { collectPolicyViolations } from "./policyViolations";
import { desktop, phone, sidebarOf } from "./steps";

// axe in light and dark mode is covered in site.spec.ts, and the focus frame
// round a stop that Tab reaches in links-focus.spec.ts.

/**
 * One value from each part of the home page that is colored in its own way.
 * Not every token: the page, its text, the drawing, the grain and the browser.
 */
const looks = {
  light: {
    page: pageColors.light,
    text: "rgb(28, 26, 24)", // #1C1A18
    drawing: "rgb(251, 250, 247)", // #FBFAF7
    grain: "0.22",
    browserBar: "#F4F2EE",
    scrollbars: "light",
  },
  dark: {
    page: pageColors.dark,
    text: "rgb(233, 231, 227)", // #E9E7E3
    drawing: "rgb(35, 35, 34)", // #232322
    grain: "0.3",
    browserBar: "#171717",
    scrollbars: "dark",
  },
};
type Mode = keyof typeof looks;
const opposite = { light: "dark", dark: "light" } as const;

/** One stop of the theme switch in view: only one switch ever is. */
function stop(page: Page, name: "Light" | "System" | "Dark") {
  return page.getByRole("radio", { name, exact: true });
}
const labels = { light: "Light", dark: "Dark" } as const;

async function expectLook(page: Page, mode: Mode) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const body = getComputedStyle(document.body);
        // The top of a plain solid: some parts have colors of their own.
        const drawing = document.querySelector(
          ".iso-solid:not([data-lit]):not([class*=board-]) > .iso-top",
        );
        const bars = document.querySelectorAll('meta[name="theme-color"]');
        return {
          page: body.backgroundColor,
          text: body.color,
          drawing: drawing && getComputedStyle(drawing).fill,
          grain: getComputedStyle(document.body, "::before").opacity,
          browserBar: [...bars]
            .map((bar) => bar.getAttribute("content"))
            .join(),
          scrollbars: getComputedStyle(document.documentElement).colorScheme,
        };
      }),
    )
    .toEqual(looks[mode]);
}

async function expectPageColor(page: Page, mode: Mode) {
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    looks[mode].page,
  );
}

/**
 * Skips a test about hover where the page's own (hover: hover) rules are off.
 * A browser without touch must have hover, so it never skips these tests.
 */
async function needsHover(page: Page) {
  const hasHover = await page.evaluate(
    () => matchMedia("(hover: hover)").matches,
  );
  if (!test.info().project.use.hasTouch) {
    expect(hasHover, "a browser without touch has hover").toBe(true);
  }
  test.skip(!hasHover, "This touch screen has no hover.");
}

/** The browser bar's color and the page's, both as the browser gives them. */
function barAndPage(page: Page) {
  return page.evaluate(() => {
    const bar = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )!;
    const sample = document.body.appendChild(document.createElement("i"));
    sample.style.color = bar.content;
    const { color } = getComputedStyle(sample);
    sample.remove();
    return {
      bar: color,
      page: getComputedStyle(document.body).backgroundColor,
    };
  });
}

/** How strongly two "rgb(…)" colors contrast, from 1 to 21, as WCAG counts it. */
function contrast(...colors: [string, string]) {
  const [dark, light] = colors
    .map((color) => {
      const [red, green, blue] = color.match(/[\d.]+/g)!.map((channel) => {
        const share = Number(channel) / 255;
        return share <= 0.04045
          ? share / 12.92
          : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    })
    .sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

test.describe("the choice", () => {
  for (const device of ["light", "dark"] as const) {
    for (const choice of ["light", "dark"] as const) {
      test(`${labels[choice]} on a ${device} device turns the whole page ${choice}`, async ({
        page,
      }) => {
        const violations = await collectPolicyViolations(page);
        await page.emulateMedia({ colorScheme: device });
        await page.goto("/");
        await expectLook(page, device);

        // From the other mode, so the choice always has something to change.
        await stop(page, labels[opposite[choice]]).check();
        await expectLook(page, opposite[choice]);
        await stop(page, labels[choice]).check();
        await expectLook(page, choice);
        expect(await violations()).toEqual([]);
      });
    }
  }

  test("a new visitor starts on System, and System follows the device live, also after another choice", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(stop(page, "System")).toBeChecked();
    await expectLook(page, "light");
    await page.emulateMedia({ colorScheme: "dark" });
    await expectLook(page, "dark");

    await stop(page, "Light").check();
    // The page hears of the device's change before the look is checked, so a
    // wrong answer to it would show.
    for (const colorScheme of ["light", "dark"] as const) {
      const heard = page.evaluate(
        () =>
          new Promise((resolve) =>
            matchMedia("(prefers-color-scheme: dark)").addEventListener(
              "change",
              () => requestAnimationFrame(resolve),
              { once: true },
            ),
          ),
      );
      await page.emulateMedia({ colorScheme });
      await heard;
    }
    await expectLook(page, "light");

    await stop(page, "System").check();
    await expectLook(page, "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expectLook(page, "light");
  });

  /** Opens the home page with fades on, after reduced motion finished the drawing. */
  async function openWithFades(page: Page) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Replay all" }),
    ).toBeVisible();
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }

  test("changes the drawing and the links at once with the page", async ({
    page,
  }) => {
    await openWithFades(page);
    // Right after the switch's own code has run: what has started to fade. The
    // portrait's sketch may still be drawing itself, which is no fade.
    await page.evaluate(() =>
      window.addEventListener("change", () => {
        document.documentElement.dataset.fades = String(
          document
            .getAnimations()
            .filter(
              (animation) =>
                !(
                  animation instanceof CSSAnimation &&
                  ["draw-stroke", "show-marker"].includes(
                    animation.animationName,
                  )
                ),
            ).length,
        );
      }),
    );
    for (const name of ["Dark", "Light"] as const) {
      await stop(page, name).check();
      await expect(page.locator("html")).toHaveAttribute("data-fades", "0");
      await expectLook(page, name === "Dark" ? "dark" : "light");
      await page.evaluate(() => delete document.documentElement.dataset.fades);
    }
  });

  test("leaves the hover fades of the links and the drawing on", async ({
    page,
  }) => {
    // The drawing answers pointing only at a phase that is already drawn.
    await openWithFades(page);
    await needsHover(page);
    await stop(page, "Dark").check();
    for (const [fading, hovered] of [
      [
        // The owner's name: it fades as links do unless they turn it off.
        sidebarOf(page).getByRole("link", { name: "Mhel Gruezo" }),
        sidebarOf(page).getByRole("link", { name: "Mhel Gruezo" }),
      ],
      [
        page.locator(".board-svg"),
        page.getByRole("button", { name: "Plan: play this phase" }),
      ],
    ]) {
      await fading.evaluate((element) =>
        element.addEventListener(
          "transitionrun",
          () => element.setAttribute("data-faded", ""),
          { once: true },
        ),
      );
      await hovered.hover();
      await expect(fading).toHaveAttribute("data-faded", "");
    }
  });

  test("survives a reload and applies on every page", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await stop(page, "Dark").check();
    await page.reload();
    await expectLook(page, "dark");
    for (const { path } of pages) {
      await page.goto(path);
      await expect(stop(page, "Dark")).toBeChecked();
      await expectPageColor(page, "dark");
    }

    // System is remembered too.
    await stop(page, "System").check();
    await page.reload();
    await expect(stop(page, "System")).toBeChecked();
    await expectPageColor(page, "light");
  });

  for (const choice of ["light", "dark"] as const) {
    test(`a saved ${labels[choice]} is already applied while the main script is held back`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: opposite[choice] });
      await page.goto("/");
      await stop(page, labels[choice]).check();

      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route("**/assets/*.js", async (route) => {
        await held;
        await route.continue();
      });
      const asked = page.waitForRequest("**/assets/*.js");
      // Nothing can be painted before <body> exists, so the mode is set by then.
      await page.addInitScript(() => {
        new MutationObserver((_, observer) => {
          if (!document.body) return;
          observer.disconnect();
          const { dataset } = document.documentElement;
          dataset.themeAtBody = dataset.theme ?? "none";
        }).observe(document, { childList: true, subtree: true });
      });
      await page.reload({ waitUntil: "commit" });
      await asked;
      await expectPageColor(page, choice);
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
        "content",
        looks[choice].browserBar,
      );
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme-at-body",
        choice,
      );
      await expect(page.locator("#root")).toBeEmpty();

      release();
      await expect(stop(page, labels[choice])).toBeChecked();
    });
  }

  test("still works for the visit when the browser blocks storage", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Blocked", "SecurityError");
        },
      }),
    );
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await stop(page, "Dark").check();
    await expectLook(page, "dark");

    // To another page and back to the first, without loading the site again.
    await page.getByRole("link", { name: "Read the case study" }).click();
    await expect(page).toHaveURL("/projects/ai-content-generator");
    await expect(stop(page, "Dark")).toBeChecked();
    await expectPageColor(page, "dark");
    expect(errors).toEqual([]);
  });
});

test("no style in the built stylesheet asks the device for its mode, or uses light-dark()", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const sheets = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLLinkElement).href),
    );
  expect(sheets).not.toEqual([]);
  for (const sheet of sheets) {
    const css = await (await request.get(sheet)).text();
    expect(css).toContain("data-theme"); // it is the site's stylesheet
    expect(css).not.toContain("prefers-color-scheme");
    // iOS 17.0 to 17.4 is supported and doesn't know it.
    expect(css).not.toContain("light-dark(");
  }
});

for (const mode of ["light", "dark"] as const) {
  // The color is written in index.html, theme.js and index.css.
  test(`the browser bar has exactly the page's color in ${mode} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/");
    const colors = await barAndPage(page);
    expect(colors.page).toBe(pageColors[mode]);
    expect(colors.bar).toBe(colors.page);
  });
}

test("the browser bar has the page's color when theme.js doesn't load", async ({
  page,
}) => {
  await page.route("**/theme.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const colors = await barAndPage(page);
  expect(colors.bar).toBe(colors.page);
});

test("the dark mode prints with dark text, because paper has no dark background", async ({
  page,
}) => {
  await page.goto("/");
  await stop(page, "Dark").check();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("body")).toHaveCSS("color", looks.light.text);
});

test.describe("the look", () => {
  for (const { place, viewport, width, height } of [
    { place: "sidebar", viewport: desktop, width: 34, height: 28 },
    { place: "footer", viewport: phone, width: 44, height: 44 },
  ]) {
    test(`at ${viewport.width}px it is in the ${place}, with Light, System and Dark in a row of ${width} × ${height}px stops`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const holder =
        place === "sidebar" ? sidebarOf(page) : page.getByRole("contentinfo");
      const themeSwitch = holder.getByRole("group", { name: "Theme" });
      await expect(themeSwitch).toBeVisible();
      await expect(page.getByRole("radio")).toHaveCount(3); // the only one

      const [first, ...others] = await Promise.all(
        (["Light", "System", "Dark"] as const).map(async (name) => {
          const radio = themeSwitch.getByRole("radio", { name, exact: true });
          return (await radio.boundingBox())!;
        }),
      );
      expect(first).toMatchObject({ width, height });
      expect(others).toEqual([
        { ...first, x: first.x + width },
        { ...first, x: first.x + 2 * width },
      ]);
    });
  }

  for (const [mode, { ink, grey, line, accent }] of [
    [
      "light",
      {
        ink: "rgb(28, 26, 24)", // #1C1A18
        grey: "rgb(92, 88, 83)", // #5C5853
        line: "rgb(181, 175, 165)", // #B5AFA5
        accent: "rgb(96, 16, 26)", // #60101A
      },
    ],
    [
      "dark",
      {
        ink: "rgb(233, 231, 227)", // #E9E7E3
        grey: "rgb(162, 159, 153)", // #A29F99
        line: "rgb(76, 74, 70)", // #4C4A46
        accent: "rgb(217, 37, 61)", // #D9253D
      },
    ],
  ] as const) {
    test(`in ${mode} mode the chosen icon is ink over a 2px ink bar, and the others are grey`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.goto("/");
      const themeSwitch = page.getByRole("group", { name: "Theme" });
      await expect(themeSwitch).toHaveCSS("border-bottom", `1px solid ${line}`);

      const stops = () =>
        themeSwitch.locator("label").evaluateAll((labels) =>
          labels.map((label) => {
            const bar = getComputedStyle(label, "::after");
            const hasBar = bar.content !== "none";
            return [
              getComputedStyle(label.querySelector("path")!).fill,
              hasBar ? `${bar.height} ${bar.backgroundColor}` : "no bar",
            ];
          }),
        );
      const chosen = [ink, `2px ${ink}`];
      const other = [grey, "no bar"];
      await expect.poll(stops).toEqual([other, chosen, other]);
    });

    test(`in ${mode} mode an icon turns accent on hover, but the chosen one stays ink`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.goto("/");
      await needsHover(page);
      const icon = (name: "Light" | "System") =>
        page.locator("label", { has: stop(page, name) }).locator("path");
      await stop(page, "Light").hover();
      await expect(icon("Light")).toHaveCSS("fill", accent);
      await stop(page, "System").hover();
      await expect(icon("System")).toHaveCSS("fill", ink);
      await expect(icon("Light")).toHaveCSS("fill", grey);
    });
  }

  test("in high-contrast mode, only the chosen stop is filled, and its icon stands out on the fill", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium can imitate it.");
    const stops = () =>
      page.getByRole("radio").evaluateAll((radios) => {
        // The system's own color, as this browser paints it.
        const sample = document.body.appendChild(document.createElement("i"));
        sample.style.backgroundColor = "Highlight";
        const highlight = getComputedStyle(sample).backgroundColor;
        sample.remove();
        return radios.map((radio) => {
          const label = radio.parentElement!;
          const fill = getComputedStyle(label).backgroundColor;
          const icon = getComputedStyle(label.querySelector("path")!).fill;
          return { isFilled: fill === highlight, fill, icon };
        });
      });
    // The system's colors differ in each mode.
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ forcedColors: "active", colorScheme });
      await page.goto("/");
      for (const [name, place] of [
        ["System", 1],
        ["Dark", 2],
        ["Light", 0],
      ] as const) {
        await stop(page, name).check();
        const all = await stops();
        expect(all.map(({ isFilled }) => isFilled)).toEqual(
          [0, 1, 2].map((i) => i === place),
        );
        // What WCAG asks of an icon.
        const { fill, icon } = all[place];
        expect(
          contrast(fill, icon),
          `${name}'s icon ${icon} on ${fill}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
