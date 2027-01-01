import { useId, useRef, useState, type CSSProperties } from "react";
import { drawPageLines, shareNearWords } from "../portrait/pageLines";
import { useFirstScreen } from "../useFirstScreen";

/** When the first line starts to be drawn, and how long after it each next one does. */
const firstStart = 700; // ms
const nextStart = 12; // ms

/** Room below the cards' top edge for the markers on their corners, in px. */
const markerRoom = 6;

/**
 * The room's lines, carried on from the portrait through the first screen,
 * behind everything on it. They fade around words. portrait.css holds their
 * look.
 */
export function PageLines() {
  const element = useRef<SVGSVGElement>(null);
  const screen = useFirstScreen(element);
  const id = useId();
  // Drawn once: a line that comes into view later is simply there.
  const [isDrawn, setIsDrawn] = useState(false);

  const lines = screen && drawPageLines(screen);
  const area = screen && {
    x: screen.left,
    y: screen.top,
    width: screen.right - screen.left,
    height: screen.cards.top - screen.top + markerRoom / screen.unit,
  };

  return (
    <svg
      ref={element}
      className="page-lines"
      aria-hidden="true"
      viewBox={area && `${area.x} ${area.y} ${area.width} ${area.height}`}
      style={
        area &&
        ({
          "--lines-left": area.x,
          "--lines-top": area.y,
          "--lines-width": area.width,
          "--lines-height": area.height,
        } as CSSProperties)
      }
      data-drawn={isDrawn || undefined}
      onAnimationEnd={({ currentTarget }) => {
        const moving = currentTarget.getAnimations({ subtree: true });
        if (moving.length === 0) setIsDrawn(true);
      }}
    >
      {lines && (
        <>
          <defs>
            {lines.map(({ from, to, stops }, index) => (
              <linearGradient
                key={index}
                id={`${id}${index}`}
                gradientUnits="userSpaceOnUse"
                x1={from[0]}
                y1={from[1]}
                x2={to[0]}
                y2={to[1]}
              >
                {stops.map(([offset, strength]) => (
                  <stop
                    key={offset}
                    offset={offset}
                    stopColor="currentColor"
                    stopOpacity={strength}
                  />
                ))}
              </linearGradient>
            ))}
          </defs>
          {lines.map(({ path, width }, index) => (
            <path
              key={index}
              className="page-line"
              d={path}
              pathLength={1}
              stroke={`url(#${id}${index})`}
              strokeWidth={width / screen.unit}
              style={{
                animationDelay: `${firstStart + index * nextStart}ms`,
              }}
            />
          ))}
          {screen.cards.corners.map((x, index) => (
            <g
              key={index}
              className="page-marker"
              style={
                {
                  "--share": shareNearWords([x, screen.cards.top], screen),
                } as CSSProperties
              }
              transform={`translate(${x} ${screen.cards.top}) scale(${1 / screen.unit})`}
            >
              <path className="portrait-marker-square" d={square} />
              <path d={crossingLines} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/** A marker, in px: a 5px square, whose lines run on 2.5px past its corners. */
const square = "M-2.5-2.5h5v5h-5z";
const crossingLines = "M-5-2.5H5M-5 2.5H5M-2.5-5V5M2.5-5V5";
