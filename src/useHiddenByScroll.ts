import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { onScrollByHand } from "./onScrollByHand";
import { isAtPageEnd } from "./useCurrentPlace";

/** A finger that rests on the screen still moves the page a little. */
const smallestScrollDown = 6; // px

/**
 * True while the bottom bar is out of the way: after a scroll down, until any
 * scroll up or the page's end.
 *
 * Following a link, or opening a page, scrolls too. The bar shows through
 * that and stays, until the visitor scrolls by hand.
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
      // Safari bounces past the top, and its way back isn't a scroll down.
      const scrollY = Math.max(0, window.scrollY);
      const isUp = scrollY < previous;
      previous = scrollY;
      if (scrollY === 0 || isUp || isHeld.current || isAtPageEnd()) {
        start = scrollY;
        setIsHidden(false);
      } else if (scrollY - start > smallestScrollDown) {
        setIsHidden(true);
      }
    }
    const stop = onScrollByHand(() => {
      isHeld.current = false;
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      stop();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return isHidden;
}
