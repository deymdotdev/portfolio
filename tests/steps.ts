import { expect, type Locator, type Page } from "@playwright/test";

// The steps many tests repeat. What each navigation does itself is tested in
// navigation.spec.ts.

export const smallPhone = { width: 320, height: 640 };
export const phone = { width: 390, height: 844 };
export const desktop = { width: 1280, height: 800 };

/** The short role shows only in the sidebar, so it marks the sidebar. */
export const sidebarRole = "Front-end Developer";

/** The navigation from 1024px. */
export function sidebarOf(page: Page) {
  return page.getByRole("banner").filter({ hasText: sidebarRole });
}

/** The navigation below 1024px: the only one with a Home item. */
export function bottomBarOf(page: Page) {
  return page
    .getByRole("navigation", { name: "Sections" })
    .filter({ has: page.getByRole("link", { name: "Home", exact: true }) });
}

/** The two navigations, each with a window it shows in, for tests that run once per navigation. */
export const navigations = {
  sidebar: { viewport: desktop, find: sidebarOf },
  "bottom bar": { viewport: phone, find: bottomBarOf },
};

/** What the portrait is called for screen readers. */
export const portraitDescription = "Mhel Gruezo, in black and white";

/** The portrait in the hero, from 768px. */
export function portraitOf(page: Page) {
  return page.getByRole("img", { name: portraitDescription });
}

/** The links in the list of sections of the navigation in view: only one ever is. */
export function sectionLinks(page: Page) {
  return page.getByRole("navigation", { name: "Sections" }).getByRole("link");
}

/** The names of these links, as a screen reader says them. */
export function linkNames(links: Locator) {
  return links.evaluateAll((all) =>
    all.map((link) => link.getAttribute("aria-label") ?? link.textContent),
  );
}

/** Goes to `path` at the navigation's window size and follows a section link in it. */
export async function followSectionLink(
  page: Page,
  from: keyof typeof navigations,
  path: string,
  label: string,
) {
  const { viewport, find } = navigations[from];
  await page.setViewportSize(viewport);
  await page.goto(path);
  await find(page).getByRole("link", { name: label, exact: true }).click();
}

/**
 * Waits until the page, or a row that scrolls sideways, stands still, and has
 * noticed where: browsers glide.
 */
export async function waitUntilStill(page: Page, row?: Locator) {
  await (row ?? page.locator("html")).evaluate(async (scroller) => {
    const place = () => `${scroller.scrollLeft} ${scroller.scrollTop}`;
    let still = 0;
    for (let last = place(); still < 10; last = place()) {
      await new Promise(requestAnimationFrame);
      still = place() === last ? still + 1 : 0;
    }
  });
}

/** How far down the page is scrolled. */
export const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/** Nothing sticks out to the right: a scroll sideways doesn't move the page. */
export async function expectNoSidewaysScroll(page: Page) {
  const moved = await page.evaluate(() => {
    window.scrollTo({ left: 500, behavior: "instant" });
    const { scrollX } = window;
    window.scrollTo({ left: 0, behavior: "instant" });
    return scrollX;
  });
  expect(moved, "how far the page scrolls sideways").toBe(0);
}

/** Scrolls by hand with a key, all the way. */
export async function scrollWith(page: Page, key: string) {
  await page.keyboard.press(key);
  await waitUntilStill(page);
}

/** The jump landed: the address, keyboard focus on the section, and its heading in view. */
export async function expectAtSection(page: Page, label: string, id: string) {
  await expect(page).toHaveURL(`/#${id}`);
  const section = page.getByRole("region", { name: label, exact: true });
  await expect(section).toHaveAttribute("id", id);
  await expect(section).toBeFocused();
  await expect(
    section.getByRole("heading", { level: 2, name: label }),
  ).toBeInViewport();
}
