import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { CaseStudyScreen } from "../content/caseStudies";
import { screenViewer } from "../content/site";

/** No scrolling for this long, and no finger on it: the track has come to rest. */
const restTime = 100; // ms

/** The viewer's two versions of a screen, by the size of their files in px. */
export const screenSizes = {
  wide: { width: 2560, height: 1440 },
  phone: { width: 780, height: 1688 },
};

/**
 * The viewer's screens on a touch screen, side by side: a swipe goes to the next.
 * The browser does the swiping and the snapping.
 *
 * To wrap round, the track also has a copy of the last screen before the first
 * and of the first after the last. When it comes to rest on a copy, it jumps to
 * the real one, which looks the same.
 */
export function ScreenTrack({
  screens,
  index,
  version,
  onMove,
}: {
  screens: CaseStudyScreen[];
  index: number;
  version: keyof typeof screenSizes;
  onMove: (index: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const last = screens.length - 1;
  /** For each slot of the track, the place in `screens` of the one it shows. */
  const slots = [last, ...screens.keys(), 0];

  function nearestSlot() {
    const { scrollLeft, clientWidth } = track.current!;
    return Math.round(scrollLeft / clientWidth);
  }
  function jumpTo(slot: number) {
    track.current!.scrollLeft = slot * track.current!.clientWidth;
  }
  /** To the open screen, whose slot comes after the copy of the last one. */
  function jumpToScreen() {
    jumpTo(index + 1);
  }

  // The place the track has last reported, or was sent to. The arrow keys and
  // the buttons change `index` without it, and then the track follows at once.
  const trackPlace = useRef<number>(null);
  const onIndex = useEffectEvent(() => {
    if (trackPlace.current === index) return;
    trackPlace.current = index;
    jumpToScreen();
  });
  useLayoutEffect(() => onIndex(), [index]);

  const onScroll = useEffectEvent(() => {
    const place = slots[nearestSlot()];
    if (place === undefined || place === trackPlace.current) return;
    trackPlace.current = place;
    onMove(place);
  });
  /**
   * From a copy to the real screen. It goes by where the track is and not by
   * `index`: on a busy phone this can run before onScroll knows of the move.
   */
  const onRest = useEffectEvent(() => {
    const { scrollLeft, clientWidth } = track.current!;
    const slot = nearestSlot();
    const isCopy = slot === 0 || slot === slots.length - 1;
    const isSnapped = Math.abs(scrollLeft - slot * clientWidth) <= 1;
    if (isCopy && isSnapped) jumpTo(slots[slot] + 1);
  });
  const onResize = useEffectEvent(jumpToScreen);

  useEffect(() => {
    const element = track.current!;
    let isTouched = false;
    let rest: number | undefined;
    function waitForRest() {
      window.clearTimeout(rest);
      if (!isTouched) rest = window.setTimeout(() => onRest(), restTime);
    }
    function onScrolled() {
      onScroll();
      waitForRest();
    }
    function onTouch({ touches }: TouchEvent) {
      // A quick visitor swipes on before the track has rested on a copy.
      if (!isTouched) onRest();
      isTouched = touches.length > 0;
      waitForRest();
    }
    // While the visitor has zoomed in with two fingers, a finger looks around
    // the screen and must not swipe it away.
    const view = window.visualViewport;
    function onZoom() {
      element.toggleAttribute("data-zoomed", !!view && view.scale > 1.01);
    }
    // Turning the phone or tablet makes each slot wider, so the place changes too.
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      onResize();
    });

    onZoom();
    observer.observe(element);
    view?.addEventListener("resize", onZoom);
    const passive = { passive: true };
    element.addEventListener("scroll", onScrolled, passive);
    element.addEventListener("touchstart", onTouch, passive);
    element.addEventListener("touchend", onTouch, passive);
    element.addEventListener("touchcancel", onTouch, passive);
    return () => {
      window.clearTimeout(rest);
      observer.disconnect();
      view?.removeEventListener("resize", onZoom);
      element.removeEventListener("scroll", onScrolled);
      element.removeEventListener("touchstart", onTouch);
      element.removeEventListener("touchend", onTouch);
      element.removeEventListener("touchcancel", onTouch);
    };
  }, []);

  return (
    // A stop for Tab, as a row of pictures is, because it scrolls.
    <div
      ref={track}
      className="screen-track"
      role="group"
      aria-label={screenViewer.trackLabel}
      tabIndex={0}
    >
      {slots.map((place, slot) => {
        const { alt, files } = screens[place];
        const distance = Math.abs(place - index);
        const isNear = distance <= 1 || distance === last;
        return (
          <div
            key={slot}
            className="screen-slot"
            aria-hidden={slot !== index + 1}
          >
            {/* Only the open screen and the ones next to it load. */}
            {isNear && (
              <img src={files[version]} alt={alt} {...screenSizes[version]} />
            )}
          </div>
        );
      })}
    </div>
  );
}
