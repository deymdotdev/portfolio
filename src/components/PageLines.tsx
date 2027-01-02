import { memo, useId, useRef, useState, type CSSProperties } from "react";
import {
  drawCardLine,
  drawRoomLines,
  shareNearWords,
  type FirstScreen,
  type PageLine,
} from "../portrait/pageLines";
import { useFirstScreen } from "../useFirstScreen";

/** When the first line of the room and of the cards starts to be drawn, and how long after it each next one does. */
const roomStart = 700; // ms
const cardStart = 1300; // ms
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
  const { screen, corners } = useFirstScreen(element);
  // Drawn once: a line that a wider window adds later is simply there.
  const [isDrawn, setIsDrawn] = useState(false);

  const area = screen && {
    x: screen.left,
    y: screen.top,
    width: screen.right - screen.left,
    height: screen.cardsTop - screen.top + markerRoom / screen.unit,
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
      {screen && (
        <>
          <RoomLines screen={screen} />
          {corners.map((corner, index) => (
            <CardLine
              key={index}
              corner={corner}
              screen={screen}
              delay={cardStart + index * nextStart}
            />
          ))}
        </>
      )}
    </svg>
  );
}

/** They stay as they are while the row of cards moves, so they aren't drawn up again. */
const RoomLines = memo(function RoomLines({ screen }: { screen: FirstScreen }) {
  return drawRoomLines(screen).map((line, index) => (
    <Line
      key={index}
      line={line}
      unit={screen.unit}
      delay={roomStart + index * nextStart}
    />
  ));
});

/**
 * The line to a card's corner, with its marker. Out of view it is only hidden:
 * taken off the page, it would draw itself again when it came back.
 */
function CardLine({
  corner,
  screen,
  delay,
}: {
  corner: number | null;
  screen: FirstScreen;
  delay: number;
}) {
  const x = corner ?? 0;
  const { cardsTop, unit } = screen;
  return (
    <g visibility={corner === null ? "hidden" : undefined}>
      <Line line={drawCardLine(x, screen)} unit={unit} delay={delay} />
      <g
        className="page-marker"
        style={
          { "--share": shareNearWords([x, cardsTop], screen) } as CSSProperties
        }
        transform={`translate(${x} ${cardsTop}) scale(${1 / unit})`}
      >
        <path className="portrait-marker-square" d={square} />
        <path d={crossingLines} />
      </g>
    </g>
  );
}

function Line({
  line: { path, width, from, to, stops },
  unit,
  delay,
}: {
  line: PageLine;
  unit: number;
  delay: number;
}) {
  const id = useId();
  return (
    <>
      <linearGradient
        id={id}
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
      <path
        className="page-line"
        d={path}
        pathLength={1}
        stroke={`url(#${id})`}
        strokeWidth={width / unit}
        style={{ animationDelay: `${delay}ms` }}
      />
    </>
  );
}

/** A marker, in px: a 5px square, whose lines run on 2.5px past its corners. */
const square = "M-2.5-2.5h5v5h-5z";
const crossingLines = "M-5-2.5H5M-5 2.5H5M-2.5-5V5M2.5-5V5";
