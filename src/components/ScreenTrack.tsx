import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { CaseStudyScreen } from "../content/caseStudies";
import { screenViewer } from "../content/site";
import { prefersReducedMotion } from "../rowStops";

/** How far past the end a finger can pull the track, and how much of the finger's way it follows. */
const longestPull = 48; // px
const pullShare = 0.3;

/** The viewer's two versions of a screen, by the size of their files in px. */
export const screenSizes = {
  wide: { width: 2560, height: 1440 },
  phone: { width: 780, height: 1688 },
};

/**
 * The viewer's screens on a touch screen, side by side: a swipe goes to the
 * next, and stops at the first and the last. The browser does the swiping and
 * the snapping. Past an end the track gives way a little and springs back.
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

  // Not clientWidth: that is rounded, and a tablet's window can be 819.4px wide.
  function slotWidth() {
    return track.current!.getBoundingClientRect().width;
  }
  function jumpToScreen() {
    track.current!.scrollLeft = index * slotWidth();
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
    const place = Math.round(track.current!.scrollLeft / slotWidth());
    if (!screens[place] || place === trackPlace.current) return;
    trackPlace.current = place;
    onMove(place);
  });
  const onResize = useEffectEvent(jumpToScreen);

  useEffect(() => {
    const element = track.current!;

    // The bounce. The browsers' own are switched off in the CSS, because
    // Android and iPhones differ. This one only moves the picture of the track:
    // it never holds up or changes a scroll, so the next swipe always works.
    let start: { x: number; y: number; ends: number[] } | null = null;
    /** The ways that are past an end from here: 1 to the right, -1 to the left. */
    function endsHere() {
      const { scrollLeft, scrollWidth, clientWidth } = element;
      return [
        ...(scrollLeft <= 1 ? [1] : []),
        ...(scrollLeft >= scrollWidth - clientWidth - 1 ? [-1] : []),
      ];
    }
    function onTouchStart({ touches }: TouchEvent) {
      const { clientX: x, clientY: y } = touches[0];
      const isSwipe = touches.length === 1 && !prefersReducedMotion();
      start = isSwipe ? { x, y, ends: endsHere() } : null;
    }
    function onTouchMove({ touches }: TouchEvent) {
      if (!start || touches.length > 1 || element.matches("[data-zoomed]")) {
        return letGo();
      }
      const across = touches[0].clientX - start.x;
      const down = touches[0].clientY - start.y;
      const way = Math.sign(across);
      // Only a swipe that starts at an end. One that gets there just stops.
      const isPastEnd = start.ends.includes(way) && endsHere().includes(way);
      if (!isPastEnd || Math.abs(across) < Math.abs(down)) return letGo();
      const pull = Math.min(Math.abs(across) * pullShare, longestPull);
      element.dataset.pulled = "";
      element.style.translate = `${way * pull}px`;
    }
    /** It springs back, by the transition in the CSS. */
    function letGo() {
      delete element.dataset.pulled;
      element.style.translate = "";
    }
    function onTouchEnd() {
      start = null;
      letGo();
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
    const onScrolled = () => onScroll();

    onZoom();
    observer.observe(element);
    view?.addEventListener("resize", onZoom);
    const passive = { passive: true };
    element.addEventListener("scroll", onScrolled, passive);
    element.addEventListener("touchstart", onTouchStart, passive);
    element.addEventListener("touchmove", onTouchMove, passive);
    element.addEventListener("touchend", onTouchEnd, passive);
    element.addEventListener("touchcancel", onTouchEnd, passive);
    return () => {
      observer.disconnect();
      view?.removeEventListener("resize", onZoom);
      element.removeEventListener("scroll", onScrolled);
      element.removeEventListener("touchstart", onTouchStart);
      element.removeEventListener("touchmove", onTouchMove);
      element.removeEventListener("touchend", onTouchEnd);
      element.removeEventListener("touchcancel", onTouchEnd);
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
      {screens.map(({ alt, files }, place) => (
        <div
          key={files.small}
          className="screen-slot"
          aria-hidden={place !== index}
        >
          {/* Only the open screen and the ones next to it load. */}
          {Math.abs(place - index) <= 1 && (
            <img src={files[version]} alt={alt} {...screenSizes[version]} />
          )}
        </div>
      ))}
    </div>
  );
}
