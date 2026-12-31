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

/**
 * Calls back when the visitor may start a scroll by hand: with the wheel, a
 * scroll key, or a finger or mouse on the page. Following a link scrolls too,
 * but never calls it. Returns the way to stop.
 */
export function onScrollByHand(onStart: () => void) {
  function onPress({ target }: PointerEvent) {
    // A press on a navigation is a tap: the page can still be gliding from the
    // last one. A finger that goes on to drag there sends touchmove.
    if (target instanceof Element && target.closest("nav")) return;
    onStart();
  }
  function onKey({ key }: KeyboardEvent) {
    if (scrollKeys.includes(key)) onStart();
  }
  window.addEventListener("wheel", onStart, { passive: true });
  window.addEventListener("touchmove", onStart, { passive: true });
  window.addEventListener("pointerdown", onPress);
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("wheel", onStart);
    window.removeEventListener("touchmove", onStart);
    window.removeEventListener("pointerdown", onPress);
    window.removeEventListener("keydown", onKey);
  };
}
