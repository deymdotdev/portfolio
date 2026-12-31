import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { onScrollByHand } from "./onScrollByHand";
import { isAtPageEnd } from "./useCurrentPlace";

// How far the page moves before the bar answers, in px. A finger that rests on
// the screen still moves it a little, and only a clear scroll up is a request
// for the bar.
const downToHide = 6;
/** On a phone held sideways 220px is half the window, so there a quarter of it is enough. */
function upToShow() {
  const { innerWidth, innerHeight } = window;
  return innerWidth > innerHeight ? Math.min(220, innerHeight / 4) : 220;
}

/**
 * True while the bottom bar is out of the way: after a scroll down, until a
 * clear scroll up, the top of the page or its end.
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
    let isAway = false;
    /** Where the page turned: its lowest place while the bar is away, else its highest. */
    let turn = window.scrollY;

    function setAway(next: boolean, scrollY: number) {
      isAway = next;
      turn = scrollY;
      setIsHidden(next);
    }
    function onScroll() {
      // Safari bounces past the top, and its way back isn't a scroll down.
      const scrollY = Math.max(0, window.scrollY);
      if (scrollY === 0 || isHeld.current || isAtPageEnd()) {
        setAway(false, scrollY);
      } else if (isAway) {
        turn = Math.max(turn, scrollY);
        if (turn - scrollY >= upToShow()) setAway(false, scrollY);
      } else {
        turn = Math.min(turn, scrollY);
        if (scrollY - turn > downToHide) setAway(true, scrollY);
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
