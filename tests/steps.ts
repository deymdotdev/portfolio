import { expect, type Locator, type Page } from "@playwright/test";

// The steps many tests repeat. The phone navigation is opened only here, so
// replacing it changes this file and that part's own tests in frame.spec.ts.

export const smallPhone = { width: 320, height: 640 };
export const phone = { width: 390, height: 844 };
export const desktop = { width: 1280, height: 800 };

/** The short role shows only in the sidebar, so it marks the sidebar. */
export const sidebarRole = "Front-end Developer";

/** The navigation from 1024px. */
export function sidebarOf(page: Page) {
  return page.getByRole("banner").filter({ hasText: sidebarRole });
}

/** The navigation below 1024px: a menu, and the button that opens it. */
export function menuOf(page: Page) {
  return page.locator("#menu");
}
export function menuButton(page: Page) {
  return page.getByRole("button", { name: "Menu" });
}

/** Opens the navigation of a page below 1024px, and returns what holds its links. */
export async function openPhoneNavigation(page: Page): Promise<Locator> {
  await menuButton(page).click();
  return menuOf(page);
}

/**
 * The two navigations, each with a window it shows in, for tests that run once
 * per navigation. `open` returns the part that holds its links.
 */
export const navigations = {
  sidebar: {
    viewport: desktop,
    open: (page: Page) => Promise.resolve(sidebarOf(page)),
  },
  menu: { viewport: phone, open: openPhoneNavigation },
};

/** The section links of the navigation in view: only one ever is. */
export function sectionLinks(page: Page) {
  return page.getByRole("navigation", { name: "Sections" }).getByRole("link");
}

/** Goes to `path` at the navigation's window size and follows a section link in it. */
export async function followSectionLink(
  page: Page,
  from: keyof typeof navigations,
  path: string,
  label: string,
) {
  const { viewport, open } = navigations[from];
  await page.setViewportSize(viewport);
  await page.goto(path);
  const navigation = await open(page);
  await navigation
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link", { name: label })
    .click();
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
