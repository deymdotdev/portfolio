import { useEffect, useState, useSyncExternalStore } from "react";
import {
  matchPath,
  NavigationType,
  useLocation,
  useNavigationType,
} from "react-router";
import { caseStudyPath, projects } from "./content/projects";
import { sections, type SectionId } from "./content/site";
import { onScrollByHand } from "./onScrollByHand";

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
 * marks anything on the 404. After a link to a section, that section stays
 * marked until the next scroll, also where the page ends before it reaches the
 * top, as About does on a tablet. Only the bottom bar marks the hero, as Home,
 * and the footer, as Contact.
 */
export function useCurrentPlace() {
  const { pathname } = useLocation();
  const followed = useFollowedSection();
  const scrolledTo = useSyncExternalStore(subscribe, () =>
    currentSection(pathname),
  );
  const section = followed ?? scrolledTo;
  const isAtFooter = useSyncExternalStore(
    subscribe,
    () => isAtPageEnd() || hasPassedLine("contact"),
  );
  const isKnownPage = pathname === "/" || section !== null;
  const barItem: BarItem | null = !isKnownPage
    ? null
    : isAtFooter && !followed
      ? "contact"
      : (section ?? "home");
  return { section, barItem };
}

/** The page has stood still for this long: the jump to a section is over. */
const jumpIsOverAfter = 200; // ms

/**
 * The section whose link the visitor just followed, until the page scrolls
 * again: by hand, because Tab moved on to something out of view, or by script.
 * The jump itself scrolls too, and may glide, so a scroll counts only once the
 * page has stood still, or after a key or a press that can start one. And only
 * if the page has moved: a busy browser can report the jump's own scroll late.
 */
function useFollowedSection() {
  const location = useLocation();
  // Back, Forward and opening a page go to a place on the page, not to a section.
  const isFollowed = useNavigationType() !== NavigationType.Pop;
  /** The visit in which the page has scrolled again. */
  const [scrolledIn, setScrolledIn] = useState<typeof location>();

  useEffect(() => {
    let isJumpOver = false;
    /** Where the jump has brought the page. */
    let place = window.scrollY;
    function endJump() {
      isJumpOver = true;
    }
    function endJumpOnTab({ key }: KeyboardEvent) {
      if (key === "Tab") endJump();
    }
    let timer = window.setTimeout(endJump, jumpIsOverAfter);
    function onScroll() {
      if (isJumpOver) {
        if (Math.abs(window.scrollY - place) >= 1) setScrolledIn(location);
        return;
      }
      place = window.scrollY;
      window.clearTimeout(timer);
      timer = window.setTimeout(endJump, jumpIsOverAfter);
    }
    const stop = onScrollByHand(endJump);
    window.addEventListener("keydown", endJumpOnTab);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      stop();
      window.removeEventListener("keydown", endJumpOnTab);
      window.removeEventListener("scroll", onScroll);
    };
  }, [location]);

  if (!isFollowed || scrolledIn === location || location.pathname !== "/") {
    return null;
  }
  return sections.find(({ id }) => location.hash === `#${id}`)?.id ?? null;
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
