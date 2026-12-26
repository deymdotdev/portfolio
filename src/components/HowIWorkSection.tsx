import { useEffect, useRef, useState } from "react";
import { howIWork } from "../content/howIWork";
import { mountBoard } from "../how-i-work/board";
import type { Mode } from "../how-i-work/player";

/**
 * The owner's workflow in four phases, beside an architect's drawing that
 * plays them. React renders the words and the buttons; src/how-i-work/ draws
 * and plays the drawing in the empty <svg>s.
 */
export function HowIWorkSection() {
  const [mode, setMode] = useState<Mode>("play");
  const area = useRef<HTMLDivElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const phases = useRef<HTMLOListElement>(null);
  const board = useRef<ReturnType<typeof mountBoard>>(null);

  useEffect(() => {
    const mounted = mountBoard({
      area: area.current!,
      svg: drawing.current!,
      lines: lines.current!,
      phases: [...phases.current!.children] as HTMLElement[],
      onMode: setMode,
    });
    board.current = mounted;
    return () => mounted.destroy();
  }, []);

  return (
    <section
      id="how-i-work"
      aria-labelledby="how-i-work-heading"
      className="how-i-work mt-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-3">
        <h2 id="how-i-work-heading">{howIWork.heading}</h2>
        <button
          type="button"
          className="small-button shrink-0 rounded-none border-(--draw-mid)"
          onClick={(event) => board.current?.toggle(event)}
        >
          {howIWork.mainButton[mode]}
        </button>
      </div>
      <p className="mt-3 max-w-[65ch] text-pretty">{howIWork.intro}</p>

      <div ref={area} className="board-area">
        <svg ref={lines} className="board-lines" aria-hidden="true" />
        <div className="board-figure">
          <svg
            ref={drawing}
            className="board-svg"
            role="img"
            aria-label={howIWork.drawingLabel}
          />
        </div>

        {/* role="list": Safari stops announcing a list once its markers are
            removed, and Tailwind removes them. */}
        <ol ref={phases} role="list" className="board-phases">
          {howIWork.phases.map(({ title, lead, detail }, i) => (
            <li key={title} className="board-phase">
              <h3>
                <button
                  type="button"
                  aria-label={howIWork.phaseButtonLabel(title)}
                  onClick={(event) => board.current?.playPhase(i, event)}
                >
                  <PlayIcon />
                  {title}
                </button>
              </h3>
              <p>{lead}</p>
              <p className="mt-1 font-heading text-small text-muted">
                {detail}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** A drafted square whose lines cross at the corners, round a triangle or a replay arrow. */
function PlayIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="32"
      height="32"
      className="board-icon"
      data-play-icon
      aria-hidden="true"
    >
      <path
        className="board-icon-box"
        d="M1 4.5H31M1 27.5H31M4.5 1V31M27.5 1V31"
      />
      <path
        className="board-icon-progress"
        d="M4.5 4.5H27.5V27.5H4.5Z"
        pathLength="1"
      />
      <path className="board-icon-play" d="M13 11.2L20.6 16L13 20.8Z" />
      <path
        className="board-icon-replay"
        d="M20.5 13.6A5 5 0 1 0 21 16M20.8 10.6V13.8H17.6"
      />
    </svg>
  );
}
