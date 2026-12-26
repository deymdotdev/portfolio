/** One phase of the workflow. Its button replays its part of the drawing. */
export interface HowIWorkPhase {
  title: string;
  /** The point of the phase, in one short sentence. */
  lead: string;
  /** What happens in it. */
  detail: string;
}

export interface HowIWork {
  heading: string;
  intro: string;
  /** In order. The drawing has one part for each, so there are always four. */
  phases: [HowIWorkPhase, HowIWorkPhase, HowIWorkPhase, HowIWorkPhase];
  /** The main button's words, by what it does next. */
  mainButton: { play: string; pause: string; replay: string };
  /** Read by screen readers instead of a phase button's title. */
  phaseButtonLabel: (title: string) => string;
  /** Describes the drawing to visitors who can't see it. */
  drawingLabel: string;
}

/** The How I work section. The owner approved these words. */
export const howIWork: HowIWork = {
  heading: "How I work",
  intro:
    "Great software comes from clarity and structure, not guesswork. I take every feature from idea to production in four focused stages, pairing modern front-end craft with AI workflows and strict verification.",
  phases: [
    {
      title: "Discover",
      lead: "Understand the goal before starting.",
      detail: "Clarify requirements, constraints, and edge cases early.",
    },
    {
      title: "Plan",
      lead: "Create a clear, predictable roadmap.",
      detail:
        "Write specs, structure components, and define acceptance criteria.",
    },
    {
      title: "Build",
      lead: "Turn ideas into reliable, working software.",
      detail:
        "Pair modern front-end architecture with AI agents and strict testing.",
    },
    {
      title: "Ship",
      lead: "Launch smoothly, ready for real users.",
      detail:
        "Review every change, pass automated checks, and publish clean releases.",
    },
  ],
  mainButton: { play: "Play all", pause: "Pause", replay: "Replay all" },
  phaseButtonLabel: (title) => `${title}: play this phase`,
  drawingLabel:
    "An architect's drawing board with a wooden holder at the back. Loose notes slide off a rough pencil sketch of a web page and line up in the margin, and the sketch is stood in the holder. A sliding rule turns a tracing of it into an exact plan, which is stood in front of the sketch. Blocks rise from the plan on the board, and a set square corrects the one that is off. They become the finished page, a browser window, which is set in the front of the holder. Faint guides join the corners.",
};
