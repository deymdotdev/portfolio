import { useRef, type FocusEvent, type ReactNode } from "react";
import { moveRowTo, rowStops, showWhole } from "../rowStops";
import { useRowDrag } from "../useRowDrag";
import { useRowPlace } from "../useRowPlace";
import { SquareButton } from "./SquareButton";

/** About how long a browser glides after a press. */
const arrowGlide = 500; // ms

/**
 * One row of pictures that starts at its column's left edge and runs to the
 * window's right edge. Visitors swipe it, drag it with the mouse, or use the
 * arrow keys and the two arrows, which show from 640px. When everything fits,
 * the row stands still and the arrows and the fade are gone.
 *
 * Its children are <li>s: PictureItem in each one, or text. The last one can be
 * <NextFrames />, the drawing that runs on after the pictures.
 */
export function PictureRow({
  heading,
  label,
  arrowLabels,
  children,
}: {
  /** Sits across from the arrows. Without one, the arrows stand alone. */
  heading?: ReactNode;
  /** The row's name for screen readers. */
  label: string;
  arrowLabels: { back: string; on: string };
  children: ReactNode;
}) {
  const column = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const { hasMoreBefore, hasMoreAfter } = useRowPlace(column, row);
  useRowDrag(row);
  const moves = hasMoreBefore || hasMoreAfter;

  // Where the last press sent the row. A second press while the row still
  // glides counts from there, so quick presses each move it by one picture.
  const lastMove = useRef({ goal: 0, time: -Infinity });

  function move(way: "back" | "on", time: number) {
    const { goal, time: lastTime } = lastMove.current;
    const from = time - lastTime < arrowGlide ? goal : row.current!.scrollLeft;
    const stops = rowStops(row.current!);
    const next =
      way === "on"
        ? stops.find((stop) => stop > from + 1)
        : stops.reverse().find((stop) => stop < from - 1);
    if (next === undefined) return;
    lastMove.current = { goal: next, time };
    moveRowTo(row.current!, next);
  }

  /** The visitor moves the row another way, so the next press counts from where it is. */
  function forgetLastMove() {
    lastMove.current.time = -Infinity;
  }

  /** Keyboard focus on a picture. A press with the mouse moves nothing. */
  function onFocus({ target, currentTarget }: FocusEvent<HTMLElement>) {
    const item = [...currentTarget.children].find((it) => it.contains(target));
    // data-quiet-focus: the viewer gave focus back after a click or a tap.
    const isKeyboard = target.matches(":focus-visible:not([data-quiet-focus])");
    if (!item || !isKeyboard) return;
    // A frame later: Safari stops a glide that starts while focus still moves.
    requestAnimationFrame(() => showWhole(currentTarget, item));
  }

  return (
    <div ref={column} className="picture-row" data-moves={moves || undefined}>
      <div className="picture-row-top">
        {heading}
        {moves && (
          <div className="picture-row-arrows">
            {/* Not the disabled attribute: a button that turns it on while
                it has keyboard focus loses the visitor's place. */}
            <SquareButton
              label={arrowLabels.back}
              icon="back"
              aria-disabled={!hasMoreBefore}
              onClick={(event) => move("back", event.timeStamp)}
            />
            <SquareButton
              label={arrowLabels.on}
              icon="on"
              aria-disabled={!hasMoreAfter}
              onClick={(event) => move("on", event.timeStamp)}
            />
          </div>
        )}
      </div>
      <div className="picture-row-window">
        {/* role="list": Safari stops announcing a list once its markers are
            removed, and Tailwind removes them. It takes focus only while it
            moves, so that the arrow keys can scroll it. */}
        <ul
          ref={row}
          role="list"
          aria-label={label}
          tabIndex={moves ? 0 : undefined}
          data-more={hasMoreAfter || undefined}
          onFocus={onFocus}
          onPointerDown={forgetLastMove}
          onWheel={forgetLastMove}
        >
          {children}
        </ul>
      </div>
    </div>
  );
}

/**
 * After the last picture, from 640px: the row goes on as a drawing of empty
 * frames that fades out. It fills what is left of the window, and at the end of
 * a long row half a frame shows. It holds nothing, so screen readers skip it.
 */
export function NextFrames() {
  return <li aria-hidden="true" className="next-frames" />;
}
