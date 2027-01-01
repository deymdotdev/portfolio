import { useLayoutEffect, type RefObject } from "react";

/**
 * Keeps each phrase of a headline on one line while every one of them fits.
 * When one doesn't, it sets data-even on the headline, which then gets lines of
 * even length. The styles are in the headline utility in index.css.
 *
 * It measures, because CSS can't ask whether words fit. `column` is an element
 * as wide as the headline whose height doesn't follow it: a browser complains
 * when what it watches changes size in answer.
 */
export function usePhraseBreaks(
  headline: RefObject<HTMLElement | null>,
  column: RefObject<HTMLElement | null>,
) {
  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const element = headline.current!;
    // The widest phrase, and the text size it was measured at.
    let widest = 0;
    let measuredAt = "";

    function update() {
      const { fontSize } = getComputedStyle(element);
      if (fontSize !== measuredAt) {
        widest = widestPhrase(element);
        measuredAt = fontSize;
      }
      const room = element.getBoundingClientRect().width;
      element.toggleAttribute("data-even", widest > room);
    }
    function measureAgain() {
      measuredAt = "";
      update();
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(column.current!);
    // The site's font can arrive after the first paint, with other widths.
    // Safari sends no loadingdone for it, and Chrome can be ready too early.
    let isGone = false;
    void document.fonts.ready.then(() => {
      if (!isGone) measureAgain();
    });
    document.fonts.addEventListener("loadingdone", measureAgain);
    return () => {
      isGone = true;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", measureAgain);
    };
  }, [headline, column]);
}

/** How wide the widest phrase is when it doesn't wrap. */
function widestPhrase(headline: HTMLElement) {
  headline.style.whiteSpace = "nowrap";
  const widths = [...headline.children].map(
    (phrase) => phrase.getBoundingClientRect().width,
  );
  headline.style.whiteSpace = "";
  return Math.max(...widths);
}
