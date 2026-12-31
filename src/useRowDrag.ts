import { useEffect, type RefObject } from "react";
import { moveRowTo, prefersReducedMotion, rowStops } from "./rowStops";

/** A few pixels of wobble is still a click. */
const dragStart = 6; // px
/** How long the row would keep the mouse's speed after letting go. */
const glideTime = 220; // ms
/** Held still for longer than this before letting go: no glide. */
const heldStill = 80; // ms
/** The browser's own snapping returns once the row has settled, or it would jump. */
const settleTime = 450; // ms

/**
 * Drags a row with the mouse, as a finger does on a phone: it follows the
 * pointer, keeps some of its speed and settles on a picture. Touch and
 * trackpads already scroll a row by themselves, so only the mouse is handled.
 *
 * It marks the row for the CSS: data-dragging while the mouse moves it, and
 * data-settling until snapping returns.
 */
export function useRowDrag(rowRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const row = rowRef.current!;
    let press: { x: number; scrollLeft: number } | null = null;
    let isDragging = false;
    let hasDragged = false;
    let speed = 0; // px per ms, to the right through the row
    let last = { x: 0, time: 0 };
    let settling: number | undefined;

    function onDown(event: PointerEvent) {
      hasDragged = false;
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      if (row.scrollWidth <= row.clientWidth) return;
      press = { x: event.clientX, scrollLeft: row.scrollLeft };
      last = { x: event.clientX, time: event.timeStamp };
      speed = 0;
    }
    function onMove(event: PointerEvent) {
      if (!press) return;
      // The browser can miss the letting go, and then no pointerup comes.
      const isStillDown = (event.buttons & 1) === 1;
      if (!isStillDown) return onEnd(event);
      const moved = event.clientX - press.x;
      if (!isDragging) {
        if (Math.abs(moved) < dragStart) return;
        isDragging = true;
        hasDragged = true;
        // The row may still have been gliding since the press.
        press.scrollLeft = row.scrollLeft;
        window.clearTimeout(settling);
        row.dataset.dragging = "";
        row.dataset.settling = "";
        // The row keeps getting the mouse's moves, also outside the window.
        row.setPointerCapture(event.pointerId);
        getSelection()?.removeAllRanges();
      }
      const time = event.timeStamp - last.time;
      if (time > 0) {
        // Smoothed, because single moves are uneven.
        speed = 0.7 * speed + 0.3 * ((last.x - event.clientX) / time);
      }
      last = { x: event.clientX, time: event.timeStamp };
      row.scrollLeft = press.scrollLeft - moved;
    }
    function onEnd(event: PointerEvent) {
      press = null;
      if (!isDragging) return;
      isDragging = false;
      delete row.dataset.dragging;

      const isHeld = event.timeStamp - last.time > heldStill;
      const goal = row.scrollLeft + (isHeld ? 0 : speed * glideTime);
      const nearest = rowStops(row).reduce((best, stop) =>
        Math.abs(stop - goal) < Math.abs(best - goal) ? stop : best,
      );
      moveRowTo(row, nearest);
      settling = window.setTimeout(
        () => delete row.dataset.settling,
        prefersReducedMotion() ? 0 : settleTime,
      );
    }
    /**
     * Letting go ends in a click, which would open the picture under the mouse.
     * Chrome, Safari and Firefox already send it to the row, because the row
     * has the mouse. This is a safety net for a browser that doesn't. No test
     * covers it, because none of those three needs it.
     */
    function onClick(event: MouseEvent) {
      const isFromKeyboard = event.detail === 0;
      if (!hasDragged || isFromKeyboard) return;
      event.preventDefault();
      event.stopPropagation();
    }
    /** Without this, the browser drags the picture or its link instead. */
    function onNativeDrag(event: DragEvent) {
      event.preventDefault();
    }

    row.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    row.addEventListener("click", onClick, { capture: true });
    row.addEventListener("dragstart", onNativeDrag);
    return () => {
      window.clearTimeout(settling);
      row.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      row.removeEventListener("click", onClick, { capture: true });
      row.removeEventListener("dragstart", onNativeDrag);
    };
  }, [rowRef]);
}
