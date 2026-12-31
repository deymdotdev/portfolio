import { useLayoutEffect, useState, type RefObject } from "react";

// The browser rounds the row's widths, so it can stop up to a pixel short.
const slack = 1;

/**
 * Lets a row run past its column to the window's right edge, and says whether
 * there is more of it to either side.
 *
 * It measures the way to the window's right edge, and sets it on the column:
 * --row-room from the column's left edge, --row-right from its right edge. CSS
 * alone can't: 100vw counts the page's scrollbar, so on Windows the page would
 * scroll sideways by its width.
 */
export function useRowPlace(
  column: RefObject<HTMLElement | null>,
  row: RefObject<HTMLElement | null>,
) {
  const [hasMoreBefore, setHasMoreBefore] = useState(false);
  const [hasMoreAfter, setHasMoreAfter] = useState(false);

  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const columnElement = column.current!;
    const rowElement = row.current!;
    function readScroll() {
      const { scrollLeft, scrollWidth, clientWidth } = rowElement;
      const end = scrollWidth - clientWidth;
      setHasMoreBefore(end > slack && scrollLeft > slack);
      setHasMoreAfter(end > slack && scrollLeft < end - slack);
    }
    function measure() {
      const { left, right } = columnElement.getBoundingClientRect();
      const edge = document.documentElement.clientWidth;
      columnElement.style.setProperty("--row-room", `${edge - left}px`);
      columnElement.style.setProperty("--row-right", `${edge - right}px`);
      readScroll();
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    observer.observe(columnElement);
    observer.observe(rowElement);
    rowElement.addEventListener("scroll", readScroll, { passive: true });
    return () => {
      observer.disconnect();
      rowElement.removeEventListener("scroll", readScroll);
    };
  }, [column, row]);

  return { hasMoreBefore, hasMoreAfter };
}
