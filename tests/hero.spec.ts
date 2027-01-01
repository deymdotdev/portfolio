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
    const boxes = async () => [
      (await availability.boundingBox())!,
      (await place.boundingBox())!,
    ];
    for (const width of [320, 639]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(place).toBeVisible();
      const [above, below] = await boxes();
      expect(below.x, `at ${width}px`).toBe(above.x);
      expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
    }
    for (const width of [640, 1023]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(place).toBeVisible();
      const [left, right] = await boxes();
      expect(right.y, `at ${width}px`).toBe(left.y);
      expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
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
      const link = (await emailLink(page).boundingBox())!;
      const offer = (await copyButton(page).boundingBox())!;
      expect(offer.y).toBeGreaterThanOrEqual(link.y + link.height);

      await copyButton(page).click();
      await expect(
        hero.getByRole("status").filter({ hasText: "Copied" }),
      ).toHaveText("Copied");
      await expect(copyButton(page)).toHaveText("Copied");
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
