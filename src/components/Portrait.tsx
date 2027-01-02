import { useEffect, useRef, useState, type CSSProperties } from "react";
import { site } from "../content/site";
import {
  boxWidth,
  drawRoom,
  markers,
  picture,
  sheet,
  type Stroke,
  type TracedRoom,
} from "../portrait/sketch";
import { useMediaQuery } from "../useMediaQuery";
import { useWindowEdge } from "../useWindowEdge";
import { PageLines } from "./PageLines";

/** How long the page is left alone after it has loaded, before the color version is requested. */
const quietTime = 1200; // ms

/**
 * The photo of the owner beside the hero's words, from 768px. Below that it
 * isn't on the page at all, so a phone downloads nothing of it.
 */
export function Portrait() {
  const isWideEnough = useMediaQuery("(width >= 48rem)");
  return isWideEnough && <PortraitPicture />;
}

/**
 * Back to front: the page lines, behind everything on the page, then the photo,
 * its color version, the film grain, and the sketch of the room. The owner's
 * outline keeps all lines off them. portrait.css holds the look, the place and
 * the files.
 */
function PortraitPicture() {
  const place = useRef<HTMLDivElement>(null);
  useWindowEdge(place);
  const colorMayLoad = useQuietPage();
  const room = useRoom();
  const [inColor, setInColor] = useState(false);
  // Which pointer pressed last. Not every browser says so in the click itself.
  const lastPointer = useRef("mouse");

  return (
    <div ref={place} className="portrait" style={sizes}>
      {room && <PageLines />}
      <div
        role="img"
        aria-label={site.portraitDescription}
        className="portrait-picture"
        data-in-color={inColor || undefined}
        // Not :hover, which stays on after a tap on a laptop with a touch
        // screen: the next tap then couldn't switch the color off.
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setInColor(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setInColor(false);
        }}
        onPointerDown={(event) => {
          lastPointer.current = event.pointerType;
        }}
        onClick={() => {
          if (lastPointer.current !== "mouse") setInColor(!inColor);
        }}
      >
        <div className="portrait-layers">
          <div className="portrait-photo portrait-print" />
          {colorMayLoad && <div className="portrait-photo portrait-color" />}
          <div className="portrait-photo portrait-film" />
          <div className="portrait-sheet portrait-veil" />
          {room && (
            <>
              <div className="portrait-sheet">
                <Strokes strokes={room.fine} />
              </div>
              <div className="portrait-sheet portrait-sheet-long">
                <Strokes strokes={room.long} />
                {markers.map(({ x, y }) => (
                  <svg
                    key={`${x} ${y}`}
                    className="portrait-marker"
                    style={{ "--mark-x": x, "--mark-y": y } as CSSProperties}
                    viewBox={markerView}
                    aria-hidden="true"
                  >
                    <path className="portrait-marker-square" d={square} />
                    <path d={crossingLines} />
                  </svg>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** How wide and high a marker is with its crossing lines, in px. Its drawing below fits this. */
const markerSize = 15;
const markerView = `${-markerSize / 2} ${-markerSize / 2} ${markerSize} ${markerSize}`;

/** The sizes that portrait.css shares with the code, which is their one home. */
const sizes = {
  "--box-width": boxWidth,
  "--picture-top": picture.top,
  "--picture-height": picture.height,
  "--picture-raised": `${picture.raised}px`,
  "--marker-size": `${markerSize}px`,
  "--sheet-left": sheet.left,
  "--sheet-top": sheet.top,
  "--sheet-width": sheet.width,
  "--sheet-height": sheet.height,
} as CSSProperties;

/** A marker, in px: a 7px square, whose lines run on 3.5px past its corners. */
const square = "M-3.5-3.5h7v7h-7z";
const crossingLines = "M-7-3.5H7M-7 3.5H7M-3.5-7V7M3.5-7V7";

function Strokes({ strokes }: { strokes: Stroke[] }) {
  return (
    <svg
      viewBox={`${-sheet.left} ${-sheet.top} ${sheet.width} ${sheet.height}`}
      aria-hidden="true"
    >
      {strokes.map(({ path, width, opacity, delay }, index) => (
        <path
          key={index}
          className="portrait-stroke"
          d={path}
          pathLength={1}
          strokeWidth={width}
          opacity={opacity}
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </svg>
  );
}

/** The sketch of the room, once its lines are here. Without them the photo stands alone. */
function useRoom() {
  const [room, setRoom] = useState<ReturnType<typeof drawRoom>>();
  useEffect(() => {
    const request = new AbortController();
    fetch("/portrait/sketch.json", { signal: request.signal })
      .then((response) => response.json() as Promise<TracedRoom>)
      .then(
        (traced) => setRoom(drawRoom(traced)),
        () => {
          // It didn't arrive, or the portrait is gone: nothing else needs it.
        },
      );
    return () => request.abort();
  }, []);
  return room;
}

/** Turns true once the page has loaded and has then been left alone for a moment. */
function useQuietPage() {
  const [isQuiet, setIsQuiet] = useState(false);
  useEffect(() => {
    let timer: number | undefined;
    function wait() {
      timer = window.setTimeout(() => setIsQuiet(true), quietTime);
    }
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    return () => {
      window.removeEventListener("load", wait);
      clearTimeout(timer);
    };
  }, []);
  return isQuiet;
}
