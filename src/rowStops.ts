/** Where the row rests with this item at its left edge, or at the row's end. */
function stopOf(row: HTMLElement, item: Element) {
  const end = row.scrollWidth - row.clientWidth;
  const edge = parseFloat(getComputedStyle(row).paddingLeft);
  const start = row.getBoundingClientRect().left + edge - row.scrollLeft;
  return Math.min(end, Math.round(item.getBoundingClientRect().left - start));
}

/** Where a row of pictures can come to rest, as scroll positions from left to right. */
export function rowStops(row: HTMLElement): number[] {
  const end = row.scrollWidth - row.clientWidth;
  return [...new Set([...[...row.children].map((it) => stopOf(row, it)), end])];
}

/** Moves the row there: gliding, or at once for a visitor who prefers reduced motion. */
export function moveRowTo(row: HTMLElement, left: number) {
  row.scrollTo({
    left,
    behavior: prefersReducedMotion() ? "instant" : "smooth",
  });
}

/**
 * Moves the row to this item unless all of it shows, clear of the fade. The
 * browser doesn't: it leaves a control where it is when a part of it shows.
 */
export function showWhole(row: HTMLElement, item: Element) {
  const view = row.getBoundingClientRect();
  const { left, right } = item.getBoundingClientRect();
  const fade = row.matches("[data-more]")
    ? parseFloat(getComputedStyle(row).getPropertyValue("--fade"))
    : 0;
  if (left >= view.left && right <= view.right - fade) return;
  moveRowTo(row, stopOf(row, item));
}

export function prefersReducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
