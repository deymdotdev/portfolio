import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { onFontsArrive } from "./onFontsArrive";
import type { FirstScreen } from "./portrait/pageLines";
import { boxWidth, picture } from "./portrait/sketch";

/** Words, which are often narrower than the element that holds them. */
const words = ":is(header, main) :is(h1, h2, p)";
/** What is drawn as a box, so that the whole box counts. */
const boxes = ":is(header, main) :is(a, button, .status-frame)";
const cardRow = "#projects ul";
const cardPictures = "#projects .picture-frame";

/**
 * Measures the parts of the home page that the page lines have to fit, in the
 * units of the portrait beside `lines`. It measures again when one of them
 * changes size, and when the site's fonts arrive. While the row of cards moves,
 * it measures only the cards.
 *
 * `corners` has a place for each left and right edge of the cards, and for the
 * end of Up next. It is null for a corner that is out of view.
 */
export function useFirstScreen(lines: RefObject<Element | null>) {
  const [screen, setScreen] = useState<FirstScreen>();
  const [corners, setCorners] = useState<(number | null)[]>([]);

  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const portrait = lines.current!.parentElement!;
    const observer = new ResizeObserver(measure);

    let latest: FirstScreen | undefined;

    function measure() {
      const measured = measureFirstScreen(portrait);
      if (!measured) return;
      latest = measured;
      setScreen(measured);
      setCorners(measureCorners(measured));
    }
    function measureCards() {
      if (latest) setCorners(measureCorners(latest));
    }

    measure();
    const watched = [words, boxes, cardPictures, ".up-next"].join();
    for (const element of [
      document.documentElement,
      document.body,
      ...document.querySelectorAll(watched),
    ]) {
      observer.observe(element);
    }
    const stopWaiting = onFontsArrive(measure);

    // While the row moves, each frame measures the cards, and is drawn at once:
    // Chrome tells of a scroll a frame late, and the lines would trail the cards.
    const row = document.querySelector(cardRow);
    let nextFrame = 0;
    let lastPlace: number | undefined;
    function follow() {
      flushSync(measureCards);
      const place = row!.scrollLeft;
      nextFrame = place === lastPlace ? 0 : requestAnimationFrame(follow);
      lastPlace = place;
    }
    function onScroll() {
      if (nextFrame === 0) follow();
    }
    row?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      stopWaiting();
      row?.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(nextFrame);
    };
  }, [lines]);

  return { screen, corners };
}

function measureFirstScreen(portrait: Element): FirstScreen | undefined {
  const shown = portrait
    .querySelector(".portrait-picture")!
    .getBoundingClientRect();
  const card = document.querySelector(cardPictures);
  // On paper there is no portrait, and so nothing to measure by.
  if (!card || shown.width === 0) return;

  const unit = shown.width / boxWidth;
  const x = (px: number) => (px - shown.left) / unit;
  const y = (px: number) => (px - shown.top) / unit + picture.top;
  const windowEnd = document.documentElement.clientWidth;

  const column = portrait.previousElementSibling!.getBoundingClientRect();
  const cardsTop = card.getBoundingClientRect().top;
  const texts = [
    ...[...document.querySelectorAll(words)].map((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect();
    }),
    ...[...document.querySelectorAll(boxes)].map((element) =>
      element.getBoundingClientRect(),
    ),
  ];
  return {
    unit,
    left: x(0),
    right: x(windowEnd),
    top: y(-window.scrollY),
    words: { left: x(column.left), right: x(column.right) },
    cardsTop: y(cardsTop),
    texts: texts
      .filter(({ width, top }) => width > 0 && top < cardsTop)
      .map(({ left, top, width, height }) => ({
        x: x(left),
        y: y(top),
        width: width / unit,
        height: height / unit,
      })),
  };
}

function measureCorners({ unit, left, right }: FirstScreen) {
  const row = document.querySelector(cardRow)!;
  const rowStart = row.getBoundingClientRect().left;
  const windowEnd = (right - left) * unit;
  const ends = [...row.querySelectorAll(".picture-frame")].flatMap((card) => {
    const { left, right } = card.getBoundingClientRect();
    return [left, right];
  });
  // The last line goes to where Up next ends.
  const upNext = row.querySelector(".up-next");
  if (upNext) ends.push(upNext.getBoundingClientRect().right);

  // The row cuts off what has moved out of it on the left.
  const isInView = (end: number) => end >= rowStart && end < windowEnd - 4;
  return ends.map((end, i) => {
    // Two cards side by side share one corner: the left one's, while it is in view.
    const before = ends[i - 1];
    const isShared = i > 0 && isInView(before) && end - before <= 12;
    return isInView(end) && !isShared ? left + end / unit : null;
  });
}
