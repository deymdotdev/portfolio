import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { onFontsArrive } from "./onFontsArrive";
import type { FirstScreen } from "./portrait/pageLines";

/** Words, which are often narrower than the element that holds them. */
const words = ":is(header, main) :is(h1, h2, p)";
/** What is drawn as a box, so that the whole box counts. */
const boxes = ":is(header, main) :is(a, button, .status-frame)";
const cardRow = "#projects ul";
const cardPictures = "#projects .picture-frame";

/**
 * Measures the parts of the home page that the page lines have to fit, in the
 * units of the portrait beside `lines`. It measures again when one of them
 * changes size, when the site's fonts arrive, and as the row of cards moves.
 */
export function useFirstScreen(lines: RefObject<Element | null>) {
  const [screen, setScreen] = useState<FirstScreen>();

  // Before the first paint, so nothing jumps.
  useLayoutEffect(() => {
    const portrait = lines.current!.parentElement!;
    const observer = new ResizeObserver(measure);

    function measure() {
      const measured = measureFirstScreen(portrait);
      if (measured) setScreen(measured);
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

    // While the row moves, each frame measures for itself, and is drawn at once:
    // Chrome tells of a scroll a frame late, and the lines would trail the cards.
    const row = document.querySelector(cardRow);
    let nextFrame = 0;
    let lastPlace: number | undefined;
    function follow() {
      flushSync(measure);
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

  return screen;
}

function measureFirstScreen(portrait: Element): FirstScreen | undefined {
  const picture = portrait
    .querySelector(".portrait-picture")!
    .getBoundingClientRect();
  const row = document.querySelector(cardRow);
  const cards = [...document.querySelectorAll(cardPictures)].map((card) =>
    card.getBoundingClientRect(),
  );
  // On paper there is no portrait, and so nothing to measure by.
  if (!row || cards.length === 0 || picture.width === 0) return;

  const unit = picture.width / 280;
  const x = (px: number) => (px - picture.left) / unit;
  // The picture starts at y = -50 (portrait.css).
  const y = (px: number) => (px - picture.top) / unit - 50;
  const windowEnd = document.documentElement.clientWidth;

  // The last line goes to where Up next ends.
  const ends = cards.flatMap(({ left, right }) => [left, right]);
  const upNext = row.querySelector(".up-next");
  if (upNext) ends.push(upNext.getBoundingClientRect().right);
  // The row cuts off what has moved out of it on the left. Two cards side by
  // side share one corner.
  const rowStart = row.getBoundingClientRect().left;
  const corners = ends
    .filter((end) => end >= rowStart && end < windowEnd - 4)
    .filter((end, i, inView) => i === 0 || end - inView[i - 1] > 12);

  const column = portrait.previousElementSibling!.getBoundingClientRect();
  const cardsTop = cards[0].top;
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
    cards: {
      top: y(cardsTop),
      corners: corners.map(x),
    },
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
