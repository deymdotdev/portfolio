import { useLayoutEffect, type RefObject } from "react";

/**
 * Lets something run past its column to the window's right edge.
 *
 * It measures the way there, and sets it on the column: --row-room from the
 * column's left edge, --row-right from its right edge. CSS alone can't: 100vw
 * counts the page's scrollbar, so on Windows the page would scroll sideways by
 * its width.
 */
export function useWindowEdge(column: RefObject<HTMLElement | null>) {
  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const element = column.current!;
    function measure() {
      const { left, right } = element.getBoundingClientRect();
      const edge = document.documentElement.clientWidth;
      element.style.setProperty("--row-room", `${edge - left}px`);
      element.style.setProperty("--row-right", `${edge - right}px`);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    observer.observe(element);
    return () => observer.disconnect();
  }, [column]);
}
