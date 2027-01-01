import { expect, test, type Locator, type Page } from "@playwright/test";
import { desktop, phone, sidebarOf } from "./steps";

const email = "mhelgruezo@gmail.com";
const headline =
  "I’m a front-end developer building seamless websites with AI workflows";
const facts = [
  "Available now, junior front-end roles",
  "Remote or on-site, Philippines (UTC+8)",
];
const question = "No mail app opened?";

/** The hero, found by its name. The sidebar and footer repeat some of its parts. */
function heroOf(page: Page) {
  return page.getByRole("region", { name: "Mhel Gruezo" });
}

function emailLink(page: Page) {
  return heroOf(page).getByRole("link", { name: "Email me" });
}

function copyButton(page: Page) {
  return heroOf(page).getByRole("button", { name: "Copy the address" });
}

/** The words on each line of a text, as they show on screen. */
function linesOf(text: Locator) {
  return text.evaluate((element) => {
    const lines: { top: number; words: string[] }[] = [];
    const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      for (const { 0: word, index } of text.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        const { top } = range.getBoundingClientRect();
        const last = lines.at(-1);
        // Words on one line can differ by a hair.
        if (last && Math.abs(last.top - top) < 4) last.words.push(word);
        else lines.push({ top, words: [word] });
      }
    }
    return lines.map(({ words }) => words.join(" "));
  });
}

test.describe("hero", () => {
  test("shows name, headline, introduction, the two buttons and the status, in that order", async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await page.goto("/");
    const hero = heroOf(page);

    const rows = [
      hero.getByRole("heading", { level: 1, name: "Mhel Gruezo" }),
      hero.getByText(headline, { exact: true }),
      hero.getByText(
        "I enjoy shaping rough ideas into fast, user-friendly websites.",
        { exact: true },
      ),
      emailLink(page),
      ...facts.map((fact) => hero.getByText(fact, { exact: true })),
    ];
    let previousBottom = 0;
    for (const row of rows) {
      await expect(row).toBeVisible();
      const { y, height } = (await row.boundingBox())!;
      expect(y).toBeGreaterThanOrEqual(previousBottom);
      previousBottom = y + height;
    }

    const first = (await emailLink(page).boundingBox())!;
    const second = (await hero
      .getByRole("link", { name: "Resume (PDF)" })
      .boundingBox())!;
    expect(second.y).toBe(first.y);
    expect(second.x).toBeGreaterThan(first.x + first.width);
  });

  test("Email me mails the right address", async ({ page }) => {
    await page.goto("/");
    await expect(emailLink(page)).toHaveAttribute("href", `mailto:${email}`);
  });

  test("shows no email address and no offer to copy it at first", async ({
    page,
  }) => {
    await page.goto("/");
    const hero = heroOf(page);
    await expect(emailLink(page)).toBeVisible();
    await expect(hero.getByText(email)).toHaveCount(0);
    await expect(hero.getByText(question)).toHaveCount(0);
    await expect(hero.getByRole("button")).toHaveCount(0);
  });

  test("the status shows below 1024px only: stacked on phones, side by side from 640px, then in the sidebar", async ({
    page,
  }) => {
    await page.goto("/");
    const [availability, place] = facts.map((fact) =>
      heroOf(page).getByText(fact, { exact: true }),
    );
    /** Whether the second fact is under the first, or beside it. */
    const arrangement = async () => {
      const first = await availability.boundingBox();
      const second = await place.boundingBox();
      if (!first || !second) return "hidden";
      if (second.x === first.x && second.y >= first.y + first.height) {
        return "under";
      }
      if (second.y === first.y && second.x >= first.x + first.width) {
        return "beside";
      }
      return "neither";
    };
    for (const [width, wanted] of [
      [320, "under"],
      [639, "under"],
      [640, "beside"],
      [1023, "beside"],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(arrangement, `at ${width}px`).toBe(wanted);
    }

    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(sidebarOf(page).getByText("Available now")).toBeVisible();
    await expect(availability).toBeHidden();
    await expect(place).toBeHidden();
  });
});

test.describe("the headline's lines", () => {
  const even = [
    "I’m a front-end",
    "developer building",
    "seamless websites",
    "with AI workflows",
  ];
  const onePhraseEach = [
    "I’m a front-end developer",
    "building seamless websites",
    "with AI workflows",
  ];
  const twoShareALine = [
    "I’m a front-end developer",
    "building seamless websites with AI workflows",
  ];

  for (const [width, lines] of [
    [320, even],
    [360, even],
    [390, onePhraseEach],
    [820, twoShareALine],
    [1024, twoShareALine],
    [1280, twoShareALine],
    [1920, twoShareALine],
  ] as const) {
    test(`at ${width}px: ${lines.join(" / ")}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const text = heroOf(page).getByText(headline);
      await expect.poll(() => linesOf(text)).toEqual(lines);
      // And it stays so once the site's own font is there.
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await expect.poll(() => linesOf(text)).toEqual(lines);
    });
  }

  // Where the lines change is up to the browser: about 376px. Each width round
  // it must have the right ones, and so must 640px, where the text grows.
  test("no width round the change splits a phrase that fits", async ({
    page,
  }) => {
    await page.goto("/");
    const text = heroOf(page).getByText(headline);
    /** Whether each phrase, on a line of its own, is as narrow as the headline. */
    const everyPhraseFits = () =>
      text.evaluate((element, phrases) => {
        const room = element.getBoundingClientRect().width;
        const line = document.createElement("span");
        line.style.cssText = "position: absolute; white-space: nowrap";
        element.append(line);
        const fits = phrases.map((phrase) => {
          line.textContent = phrase;
          return line.getBoundingClientRect().width <= room;
        });
        line.remove();
        return fits.every(Boolean);
      }, onePhraseEach);

    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const seen = new Set<boolean>();
    for (const width of [
      ...Array.from({ length: 8 }, (_, i) => 373 + i),
      640,
    ]) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(() => page.evaluate(() => innerWidth), "the window's width")
        .toBe(width);
      // Drawn twice, so what shows belongs to this width, not to the last one.
      await page.evaluate(async () => {
        for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      });
      const fits = await everyPhraseFits();
      seen.add(fits);
      if (!fits) {
        await expect
          .poll(() => linesOf(text), `even lines at ${width}px`)
          .toEqual(even);
        continue;
      }
      const splitPhrases = async () => {
        const lines = await linesOf(text);
        return onePhraseEach.filter(
          (phrase) => !lines.some((line) => line.includes(phrase)),
        );
      };
      await expect.poll(splitPhrases, `split at ${width}px`).toEqual([]);
    }
    expect(seen, "the widths are on both sides of the change").toEqual(
      new Set([true, false]),
    );
  });

  test("they follow a window that changes its width", async ({ page }) => {
    await page.goto("/");
    const text = heroOf(page).getByText(headline);
    for (const [width, lines] of [
      [390, onePhraseEach],
      [360, even],
      [820, twoShareALine],
      [320, even],
      [390, onePhraseEach],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => linesOf(text)).toEqual(lines);
    }
  });
});

test.describe("after a click on Email me", () => {
  for (const viewport of [desktop, phone]) {
    test(`with a mouse at ${viewport.width}px, an offer to copy the address appears under the buttons, and it copies`, async ({
      page,
      context,
    }) => {
      test.skip(
        test.info().project.name !== "chromium-desktop",
        "Needs a mouse, and only Chromium lets a test grant clipboard access.",
      );
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize(viewport);
      await page.goto("/");
      const hero = heroOf(page);

      await emailLink(page).click();
      await expect(hero.getByText(question)).toBeVisible();
      await expect(copyButton(page)).toHaveText("Copy the address");
      // Screen readers announce the whole offer, not only the question.
      await expect(hero.getByRole("status").first()).toHaveText(
        `${question} Copy the address`,
      );
      const link = (await emailLink(page).boundingBox())!;
      const offer = (await copyButton(page).boundingBox())!;
      expect(offer.y).toBeGreaterThanOrEqual(link.y + link.height);

      await copyButton(page).click();
      // The question's status region comes before the one for the result.
      await expect(hero.getByRole("status").last()).toHaveText("Copied");
      const copiedButton = hero.getByRole("button", { name: "Copied" });
      await expect(copiedButton).toBeVisible();
      // It keeps its size, so that large text doesn't move what is below it.
      const copied = (await copiedButton.boundingBox())!;
      expect([copied.width, copied.height]).toEqual([
        offer.width,
        offer.height,
      ]);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        email,
      );
    });
  }

  test("when copying fails, it says so and shows the address, selected", async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.hasTouch, "Needs a mouse.");
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () =>
        Promise.reject(new DOMException("Denied", "NotAllowedError"));
    });
    await page.goto("/");
    await emailLink(page).click();
    await copyButton(page).click();

    await expect(heroOf(page).getByText(/^Couldn’t copy/)).toBeVisible();
    await expect(heroOf(page).getByText(email, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => String(window.getSelection()))).toBe(
      email,
    );
  });

  test("on a touch screen, no offer shows", async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, "Needs a touch screen.");
    for (const viewport of [phone, { width: 1024, height: 768 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await emailLink(page).tap();
      // It is on the page, which proves that the tap counted, but hidden.
      await expect(heroOf(page).getByText(question)).toBeAttached();
      await expect(heroOf(page).getByText(question)).toBeHidden();
      await expect(copyButton(page)).toHaveCount(0);
    }
  });
});
