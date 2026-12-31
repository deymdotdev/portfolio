import { useSyncExternalStore } from "react";
import { matchPath, useLocation } from "react-router";
import { caseStudyPath, projects } from "./content/projects";
import { sections, type SectionId } from "./content/site";

/** What the bottom bar can mark: the sections, and an item at each end. */
export type BarItem = "home" | SectionId | "contact";

/**
 * Where the visitor is, for both navigations. The sidebar marks `section` and
 * the bottom bar `barItem`; null marks nothing.
 *
 * A section is current once its top passes 40% of the window's height, and the
 * last one also at the end of the page, where it can be too short to get that
 * far. At the very top it's always the hero, even in a window so tall that
 * Projects is past that line. The case study belongs to Projects. Neither
 * marks anything on the 404. Only the bottom bar marks the hero, as Home, and
 * the footer, as Contact.
 */
export function useCurrentPlace() {
  const { pathname } = useLocation();
  const section = useSyncExternalStore(subscribe, () =>
    currentSection(pathname),
  );
  const isAtFooter = useSyncExternalStore(
    subscribe,
    () => isAtPageEnd() || hasPassedLine("contact"),
  );
  const isKnownPage = pathname === "/" || section !== null;
  const barItem: BarItem | null = !isKnownPage
    ? null
    : isAtFooter
      ? "contact"
      : (section ?? "home");
  return { section, barItem };
}

function subscribe(onChange: () => void) {
  // The page also grows and shrinks without a scroll, as when a font arrives.
  const observer = new ResizeObserver(onChange);
  observer.observe(document.body);
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

function currentSection(pathname: string): SectionId | null {
  if (isCaseStudy(pathname)) return "projects";
  if (pathname !== "/") return null;
  if (window.scrollY <= 0) return null;
  if (isAtPageEnd()) return sections.at(-1)!.id;
  return sections.filter(({ id }) => hasPassedLine(id)).at(-1)?.id ?? null;
}

function isCaseStudy(pathname: string) {
  return projects.some(
    ({ slug, caseStudy }) =>
      caseStudy && matchPath(caseStudyPath(slug), pathname),
  );
}

function hasPassedLine(id: string) {
  const top = document.getElementById(id)?.getBoundingClientRect().top;
  return top !== undefined && top <= window.innerHeight * 0.4;
}

/** True at the end of a page that scrolls. Browsers round, so 2px early counts. */
export function isAtPageEnd() {
  const { scrollY, innerHeight } = window;
  const { scrollHeight } = document.documentElement;
  return scrollY > 0 && scrollY + innerHeight >= scrollHeight - 2;
}
