import { expect, type Page } from "@playwright/test";

/** What one part's title did while the page scrolled from top to bottom. */
export interface PartTitle {
  heading: string;
  /** How many positions it held still at the top of the window, beside its text. */
  held: number;
  /** The closest it came to its part's first picture, in pixels. Null without pictures. */
  closest: number | null;
  /** Each position where it was not where it should be, or lay over a picture. */
  wrong: string[];
}

/**
 * Reads every part's title at positions 20px apart, down the whole page. A
 * script sets each position: a wheel or a key would take a minute, and where
 * a title sits depends only on the position, not on how the page got there.
 *
 * `holdsAt` is how far from the window's top a title holds, or null where
 * titles scroll away with the page.
 */
export async function readPartTitles(page: Page, holdsAt: number | null) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page.evaluate((holdsAt): PartTitle[] => {
    const box = (element: Element) => element.getBoundingClientRect();
    const pictures = [...document.querySelectorAll("main img")];
    const parts = [...document.querySelectorAll("main section")].map(
      (section) => {
        const title = section.querySelector("h2")!;
        const picture = section.querySelector("img");
        // A row of pictures, or the video's cover, which is on its own.
        const row = picture?.closest("ul") ?? picture;
        // The words beside the title: those before the first pictures.
        const words = [...section.querySelectorAll("p, li")].filter(
          (element) =>
            !row ||
            (!row.contains(element) &&
              element.compareDocumentPosition(row) &
                Node.DOCUMENT_POSITION_FOLLOWING),
        );
        const result: PartTitle = {
          heading: title.textContent,
          held: 0,
          closest: null,
          wrong: [],
        };
        return { title, row, first: words[0], last: words.at(-1)!, result };
      },
    );

    const end = document.documentElement.scrollHeight - innerHeight;
    for (let step = 0; step < end + 20; step += 20) {
      const y = Math.min(step, end); // the page's very end too
      scrollTo({ top: y, behavior: "instant" });
      for (const { title, row, first, last, result } of parts) {
        const at = box(title);
        if (holdsAt !== null) {
          const textTop = box(first).top;
          const textBottom = box(last).bottom;
          // Level with its text, then held, then carried off by the text's end.
          const expected = Math.min(
            Math.max(textTop, holdsAt),
            textBottom - at.height,
          );
          if (Math.abs(at.top - expected) > 1) {
            result.wrong.push(`at ${y}: ${at.top}, not ${expected}`);
          } else if (textTop < holdsAt - 1 && Math.abs(at.top - holdsAt) <= 1) {
            result.held++;
          }
        } else if (at.bottom > box(first).top + 1) {
          result.wrong.push(`at ${y}: beside or over its text`);
        }
        for (const picture of pictures) {
          const over = box(picture);
          if (
            at.left < over.right &&
            at.right > over.left &&
            at.top < over.bottom &&
            at.bottom > over.top
          ) {
            result.wrong.push(`at ${y}: over a picture`);
          }
        }
        if (row) {
          const space = box(row.querySelector("img") ?? row).top - at.bottom;
          result.closest = Math.min(result.closest ?? Infinity, space);
        }
      }
    }
    scrollTo({ top: 0, behavior: "instant" });
    return parts.map(({ result }) => result);
  }, holdsAt);
}

/** Every title was where it should be at every position, and where titles stay, each one did stay. */
export function expectTitlesInPlace(titles: PartTitle[], stay: boolean) {
  expect(titles).toHaveLength(8);
  for (const { heading, held, wrong } of titles) {
    expect(wrong, heading).toEqual([]);
    if (stay) expect(held, `"${heading}" stays in view`).toBeGreaterThan(0);
  }
}
