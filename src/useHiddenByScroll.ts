import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { isAtPageEnd } from "./useCurrentPlace";

/** The keys that scroll the page. */
const scrollKeys = [
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
];

/** A finger that rests on the screen still moves the page a little. */
const smallestScrollDown = 6; // px

/**
 * True while the bottom bar is out of the way: after a scroll down, until any
 * scroll up or the page's end.
 *
 * Following a link, or opening a page, scrolls too. The bar shows through
 * that and stays, until the visitor scrolls by hand: with the wheel, a scroll
 * key, or a finger or mouse on the page.
 */
export function useHiddenByScroll() {
  const [isHidden, setIsHidden] = useState(false);
  const isHeld = useRef(true);
  const location = useLocation();

  useLayoutEffect(() => {
    isHeld.current = true;
  }, [location]);

  useEffect(() => {
    let previous = window.scrollY;
    /** Where the current scroll down began. */
    let start = previous;

    function onScroll() {
      const { scrollY } = window;
      const isUp = scrollY < previous;
      previous = scrollY;
      if (isUp || isHeld.current || isAtPageEnd()) {
        start = scrollY;
        setIsHidden(false);
      } else if (scrollY - start > smallestScrollDown) {
        setIsHidden(true);
      }
    }
    function release() {
      isHeld.current = false;
    }
    function releaseOnKey({ key }: KeyboardEvent) {
      if (scrollKeys.includes(key)) release();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("pointerdown", release);
    window.addEventListener("keydown", releaseOnKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", release);
      window.removeEventListener("pointerdown", release);
      window.removeEventListener("keydown", releaseOnKey);
    };
  }, []);

  return isHidden;
}
