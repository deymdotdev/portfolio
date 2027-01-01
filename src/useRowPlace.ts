import { useLayoutEffect, useState, type RefObject } from "react";
import { useWindowEdge } from "./useWindowEdge";

// The browser rounds the row's widths, so it can stop up to a pixel short.
const slack = 1;

/**
 * Lets a row run past its column to the window's right edge, and says whether
 * there is more of it to either side.
 */
export function useRowPlace(
  column: RefObject<HTMLElement | null>,
  row: RefObject<HTMLElement | null>,
) {
  const [hasMoreBefore, setHasMoreBefore] = useState(false);
  const [hasMoreAfter, setHasMoreAfter] = useState(false);

  // First, because how much of the row fits depends on it.
  useWindowEdge(column);

  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const rowElement = row.current!;
    function readScroll() {
      const { scrollLeft, scrollWidth, clientWidth } = rowElement;
      const end = scrollWidth - clientWidth;
      setHasMoreBefore(end > slack && scrollLeft > slack);
      setHasMoreAfter(end > slack && scrollLeft < end - slack);
    }
    readScroll();
    // The row runs to the window's edge, so it grows and shrinks with it.
    const observer = new ResizeObserver(readScroll);
    observer.observe(rowElement);
    rowElement.addEventListener("scroll", readScroll, { passive: true });
    return () => {
      observer.disconnect();
      rowElement.removeEventListener("scroll", readScroll);
    };
  }, [row]);

  return { hasMoreBefore, hasMoreAfter };
}
