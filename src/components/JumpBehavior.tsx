import { useLayoutEffect, useRef } from "react";
import { NavigationType, useLocation, useNavigationType } from "react-router";

/**
 * React Router's <ScrollRestoration> does the scrolling: a new page opens at
 * the top, Back and Forward restore the earlier position, and an address with
 * a hash scrolls to its section. This adds two things to it:
 *
 * - A jump (a link to a section, or to the page you're on) scrolls smoothly,
 *   unless the visitor prefers reduced motion. Restoring and opening a page
 *   stay instant. It works by marking <html> for the one scroll that React
 *   Router starts in the same commit; the CSS reads the mark.
 * - After a jump, on a page opened with a hash, or after a hash typed into
 *   the address bar, keyboard focus moves to the section, so screen readers
 *   follow.
 *
 * Render it before <ScrollRestoration>: sibling layout effects run in order,
 * so the mark is set before React Router scrolls.
 */
export function JumpBehavior() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const lastPathname = useRef<string | null>(null);

  useLayoutEffect(() => {
    const previous = lastPathname.current;
    lastPathname.current = location.pathname;
    const isFirstPage = previous === null;
    const isJump =
      !isFirstPage &&
      navigationType !== NavigationType.Pop &&
      (location.hash !== "" || location.pathname === previous);

    // React Router didn't create this entry: a hash typed into the address bar.
    const isTypedHash = location.key === "default";
    if (location.hash && (isFirstPage || isJump || isTypedHash)) {
      const target = document.getElementById(idFromHash(location.hash));
      if (target) {
        if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }

    if (!isJump) return;
    const root = document.documentElement;
    root.dataset.jump = "";
    // The browser reads scroll-behavior without updating styles first, so
    // update them now, or React Router's scroll would still be instant.
    void getComputedStyle(root).scrollBehavior;
    const frame = requestAnimationFrame(() => delete root.dataset.jump);
    return () => {
      cancelAnimationFrame(frame);
      delete root.dataset.jump;
    };
  }, [location, navigationType]);

  return null;
}

function idFromHash(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}
