/**
 * Plays the drawing: moves one number, the time T, toward a goal, and calls
 * `paint` for each frame. It knows nothing about what is drawn.
 */

/** What the main button does next: play on, pause, or replay from the start. */
export type Mode = "play" | "pause" | "replay";

export interface Playback {
  T: number;
  mode: Mode;
  playing: boolean;
  /** The phase being played or last played, from 0. */
  phase: number;
  /** How much of that phase has run, 0 to 1. */
  part: number;
  /** Has anything played yet? */
  started: boolean;
}

export function createPlayer({
  figure,
  phaseEnds,
  ready,
  paint,
}: {
  /** Autoplay starts when half of this is in view. Off screen, nothing runs. */
  figure: Element;
  phaseEnds: number[];
  /** Asked before each frame. While it says no, the drawing waits. */
  ready: () => boolean;
  paint: (playback: Playback) => void;
}) {
  const end = phaseEnds[phaseEnds.length - 1];
  const startOf = (phase: number) => (phase > 0 ? phaseEnds[phase - 1] : 0);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let T = reducedMotion.matches ? end : 0;
  let goal = T;
  let playing = false;
  /** Has anything played yet? Autoplay runs only once. */
  let started = false;
  /** Did the visitor press a button? Then it plays under reduced motion too. */
  let asked = false;
  /** The phase that plays alone, if one does. */
  let solo: number | null = null;
  let inView = false;
  let frame = 0;
  let lastFrame = 0;

  function show() {
    const phase = solo ?? phaseEnds.findIndex((phaseEnd) => T <= phaseEnd);
    const start = startOf(phase);
    let mode: Mode = "play";
    if (playing) mode = "pause";
    else if (T >= end) mode = "replay";
    const part = (T - start) / (phaseEnds[phase] - start);
    paint({ T, mode, playing, phase, part, started });
  }

  function tick(now: number) {
    frame = 0;
    if (!ready()) {
      lastFrame = 0;
      return run();
    }
    // After a slow frame, move on by 1/30 s at most, so nothing jumps.
    const elapsed = lastFrame
      ? Math.min((now - lastFrame) / 1000, 1 / 30)
      : 1 / 60;
    lastFrame = now;
    T = Math.min(goal, T + elapsed);
    if (T === goal) playing = false;
    show();
    run();
  }
  function run() {
    if (!frame && inView && playing) frame = requestAnimationFrame(tick);
  }

  function playTo(time: number) {
    started = true;
    playing = true;
    goal = time;
    lastFrame = 0;
    show();
    run();
  }
  function stop(time: number) {
    playing = false;
    T = goal = time;
    cancelAnimationFrame(frame);
    frame = 0;
    show();
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const { isIntersecting, intersectionRatio } = entries[entries.length - 1];
      inView = isIntersecting;
      lastFrame = 0;
      if (!started && !reducedMotion.matches && intersectionRatio >= 0.5)
        playTo(end);
      run();
    },
    { threshold: [0, 0.5] },
  );
  observer.observe(figure);

  // Someone who turns reduced motion on now gets the finished drawing, unless
  // they pressed play themselves.
  const onPreference = () => {
    if (reducedMotion.matches && !asked) stop(end);
  };
  reducedMotion.addEventListener("change", onPreference);
  show();

  return {
    /** Plays one phase from its start, even if it is already playing. */
    playPhase(phase: number) {
      asked = true;
      solo = phase;
      T = startOf(phase);
      playTo(phaseEnds[phase]);
    },
    /** The main button: pauses, or plays on to the end, or replays from the start. */
    toggle(): "playing" | "paused" {
      if (playing) {
        stop(T);
        return "paused";
      }
      asked = true;
      solo = null;
      if (T >= end) T = 0;
      playTo(end);
      return "playing";
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reducedMotion.removeEventListener("change", onPreference);
    },
  };
}
