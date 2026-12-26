/**
 * Where everything in the drawing is, at any moment. x runs across the board,
 * y toward the viewer, z up. T is the time in seconds: the whole drawing
 * depends on T alone, so playing it is only changing T.
 */
import type { Footprint, Point, Point3 } from "./kit";

/** When each phase is finished: Discover, Plan, Build, Ship. */
export const PHASE_ENDS = [3.8, 7.1, 10.4, 13.3];

// ---------- Fixed places and sizes ----------

export const BOARD: Footprint = { x: -114, y: -101, w: 302, d: 170, r: 3 };
export const SHEET: Footprint = { x: -97, y: -56.5, w: 194, d: 105, r: 0.6 };
/** The thickness of a sheet. */
export const PAPER = 0.6;
/** The browser window drawn on the sheets, and the height of its top bar. */
export const BROWSER: Footprint = { x: -90, y: -52, w: 180, d: 96, r: 2 };
export const CHROME = 7;
export const RAILS = [-108, 104.2];
export const RAIL = { y: -72, w: 3, d: 138, h: 1.6 };
export const RULE = {
  x: -111,
  w: 221.2,
  d: 10,
  z: 1.6,
  h: 1.6,
  back: -70,
  front: 53,
};

export type BlockId =
  | "header"
  | "title-1"
  | "title-2"
  | "button"
  | "picture"
  | "card-1"
  | "card-2"
  | "card-3"
  | "footer";
/** The page's parts: each one's place on the plan, and its height as a block. */
export const BLOCKS: (Footprint & { id: BlockId; h: number })[] = [
  { id: "header", x: -84, y: -42, w: 168, d: 9.5, r: 1.5, h: 5 },
  { id: "title-1", x: -84, y: -28.5, w: 72, d: 7.5, r: 1.2, h: 4 },
  { id: "title-2", x: -84, y: -18, w: 48, d: 7.5, r: 1.2, h: 4 },
  { id: "button", x: -84, y: -6.5, w: 32, d: 9, r: 3, h: 4 },
  { id: "picture", x: 4, y: -28.5, w: 80, d: 31, r: 1.5, h: 8 },
  { id: "card-1", x: -84, y: 7, w: 52, d: 22.5, r: 2, h: 6 },
  { id: "card-2", x: -26, y: 7, w: 52, d: 22.5, r: 2, h: 6 },
  { id: "card-3", x: 32, y: 7, w: 52, d: 22.5, r: 2, h: 6 },
  { id: "footer", x: -84, y: 34, w: 168, d: 6, r: 1, h: 3 },
];
/** The block that is built too tall and out of line, until it is checked. */
const WRONG = { id: "card-3", dx: 7, extra: 10 };
/** The thickness of the finished page. */
export const PANEL = 2.4;

/** How far a sheet leans back in the holder, in degrees. */
export const LEAN = 80;
/** The holder at the back: two leaning arms, a bar between them, and a lip. */
export const STAND = {
  x: -52,
  w: 104,
  arms: [-44, 39],
  arm: 5,
  reach: 40,
  thick: 3,
  lip: { y: -77.2, d: 2.2, h: 4 },
};
/** Its three steps: one slot each for the sketch, the plan and the page. */
export const STEPS = [
  { y: -97, d: 8, h: 33.5, seat: -92 },
  { y: -89, d: 6, h: 18.5, seat: -86 },
  { y: -83, d: 9, h: 3.5, seat: -80 },
];
/** The rest heights of the tracing film (on the paper) and the sketch (on the film). */
export const FILM = 0.6;
const SKETCH = 1.2;

export const SQUARE = { y: 50, long: 43, wide: 34, bar: 4, h: 1.4 };
const SQUARE_EDGE = 84; // against the card
const SQUARE_REST = 112;
export const PENCIL = { len: 50, r: 2.2 };
const PENCIL_REST: Point3 = [120, 62, 2.2];
export const NOTE = { w: 28, d: 17, h: 0.5, r: 0.5 };
export const TRAY = {
  x: 149,
  y: -40,
  w: 34,
  d: 24,
  floor: 0.8,
  h: 4,
  wall: 1.8,
};
/**
 * The notes: the scattered place and turn, the tidy place, and when each one
 * moves. They are painted in this order. The open question goes in the tray.
 */
export const NOTES: {
  from: Point3;
  to: Point;
  t: number;
  up?: number;
  turn?: number;
  question?: boolean;
}[] = [
  { from: [-52, -33, -13], to: [126, -69.5], t: 1.05, up: 10 },
  { from: [16, -27, 11], to: [126, -49.5], t: 0.8 },
  { from: [-14, -8, -21], to: [126, -29.5], t: 0.55 },
  { from: [-61, 14, 17], to: [126, -9.5], t: 0.3 },
  { from: [52, 20, -9], to: [166, -28], t: 1.35, turn: 7, question: true },
];

// ---------- Movement ----------

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** 0 before time a, 1 after time b, and a smooth start and stop in between. */
const ease = (T: number, a: number, b: number) => {
  const t = clamp((T - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A sheet's tilt about its bottom edge, and where that edge is. */
export interface SheetPose {
  angle: number;
  y: number;
  z: number;
}

/** A flat sheet turns up about its bottom edge and is set down in a slot of the holder. */
function toHolder(
  T: number,
  from: number,
  slot: number,
  bottom: number,
  height: number,
): SheetPose {
  const { seat, h } = STEPS[slot];
  const lean = (LEAN * Math.PI) / 180;
  const drop = 5 * (1 - ease(T, from + 1.2, from + 1.42));
  return {
    angle: LEAN * ease(T, from, from + 1.0),
    y: mix(
      bottom,
      seat - Math.cos(lean) * drop,
      ease(T, from + 0.12, from + 1.2),
    ),
    z: mix(height, h + Math.sin(lean) * drop, ease(T, from, from + 0.85)),
  };
}

// Discover: the notes slide off the sketch and line up, then the sketch goes
// to the holder.

export interface NotePose {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** How much of its tick is drawn, 0 to 1. */
  tick: number;
}
export function noteAt(i: number, T: number): NotePose {
  const { from, to, t, up = 0, turn = 0, question } = NOTES[i];
  const end = t + 0.95;
  const move = ease(T, t, end - 0.2);
  const fall = ease(T, t + 0.45, end);
  const start = SKETCH + PAPER + i * NOTE.h * 1.1;
  return {
    x: mix(from[0], to[0], move),
    y: mix(from[1], to[1], move),
    z:
      mix(start, question ? TRAY.floor : 0, fall) +
      (16 + up) * Math.sin(Math.PI * move),
    turn: mix(from[2], turn, move),
    tick: ease(T, end, end + 0.25),
  };
}

export const SHEET_BOTTOM = SHEET.y + SHEET.d;
export const sketchAt = (T: number) =>
  toHolder(T, 2.3, 0, SHEET_BOTTOM, SKETCH);
/** On the board the sketch lies over the film. In the holder it is behind it. */
export const sketchBehind = (T: number) => T >= 3.75;

// Plan: the sketch shows through the film, and the rule turns it into exact
// lines. Then the film goes to the holder.

export const filmAt = (T: number) => toHolder(T, 5.6, 1, SHEET_BOTTOM, FILM);
/** How strongly the sketch shows through the film, 0 to 1. */
export const traceAt = (T: number) => ease(T, 3.85, 4.2);
export const ruleAt = (T: number) =>
  mix(RULE.back, RULE.front, ease(T, 4.15, 5.45));

export interface PencilPose {
  tip: Point3;
  axis: Point3;
}
export function pencilAt(T: number): PencilPose {
  /** 0 at rest on the board, 1 while it draws. */
  const work = ease(T, 3.8, 4.15) * (1 - ease(T, 5.45, 5.95));
  const stroke = ease(T, 4.15, 5.45);
  const [x, y, z] = PENCIL_REST;
  const axis: Point3 = [
    mix(1, 0.45, work),
    mix(0, -0.2, work),
    mix(0, 0.87, work),
  ];
  const length = Math.hypot(...axis);
  return {
    tip: [
      mix(x, -84 * Math.cos(5 * Math.PI * stroke), work),
      mix(y, ruleAt(T) - 1, work),
      mix(z, FILM + PAPER, work) + 10 * Math.sin(Math.PI * work),
    ],
    axis: [axis[0] / length, axis[1] / length, axis[2] / length],
  };
}
/** The pencil works behind the rule, and passes over it on the way there and back. */
export const pencilOver = (T: number) => T < 4.15 || T > 5.45;

// Build: the blocks rise from the plan, and the set square corrects the one
// that is off.

export function squareAt(T: number) {
  const near = SQUARE_EDGE + WRONG.dx;
  let x: number;
  if (T < 9.1) x = mix(SQUARE_REST, near, ease(T, 8.6, 9.08));
  else if (T < 9.95) x = mix(near, SQUARE_EDGE, ease(T, 9.12, 9.5));
  else x = mix(SQUARE_EDGE, SQUARE_REST, ease(T, 9.95, 10.33));
  return { x, z: 1.8 * ease(T, 8.45, 8.65) * (1 - ease(T, 10.24, 10.36)) };
}

export interface BlockPose {
  base: number;
  h: number;
  dx: number;
  /** How far its printed colors have come in, 0 to 1. */
  ink: number;
}
export function blockAt(i: number, T: number): BlockPose {
  const { id, h } = BLOCKS[i];
  const from = 7.15 + i * 0.13;
  const wrong = id === WRONG.id;
  const extra = wrong ? WRONG.extra * (1 - ease(T, 9.5, 9.9)) : 0;
  const top = mix(
    ease(T, from, from + 0.5) * (h + extra),
    PANEL,
    ease(T, 10.4, 11.0),
  );
  const base = panelAt(T);
  return {
    base,
    h: T >= 11 ? 0 : top - base,
    dx: wrong && T < 9.5 ? Math.min(WRONG.dx, squareAt(T).x - SQUARE_EDGE) : 0,
    ink: ease(T, 10.45, 10.95),
  };
}

// Ship: the blocks sink into one thin panel, the finished page, which goes to
// the front slot of the holder.

const panelAt = (T: number) => PANEL * ease(T, 10.5, 11.0);

export interface PagePose extends SheetPose {
  on: boolean;
  /** The panel's thickness. */
  t: number;
  /** Finished: it stands free, with its colors printed. */
  lit: boolean;
  /** How far the page's button stands out, the pointer has come in, and the button is pressed. */
  raise: number;
  hand: number;
  press: number;
}
export const pageAt = (T: number): PagePose => ({
  ...toHolder(T, 11, 2, BROWSER.y + BROWSER.d, PAPER),
  on: T > 10.45,
  t: panelAt(T),
  lit: T > 11,
  raise: ease(T, 11, 11.4),
  hand: ease(T, 12.2, 12.7),
  press: ease(T, 12.75, 12.86) * (1 - ease(T, 12.95, 13.12)),
});
/** The holder's lip is behind the page until the page's bottom edge has passed over it. */
export const seated = (T: number) => {
  const { y, angle } = pageAt(T);
  return y + PANEL * Math.sin((angle * Math.PI) / 180) < STAND.lip.y;
};

// ---------- Guides and view ----------

/** How far phase i's construction lines are drawn, 0 to 1. */
export const guideAt = (i: number, T: number) =>
  [
    ease(T, 3.3, 3.8),
    ease(T, 6.6, 7.1),
    ease(T, 9.9, 10.35),
    ease(T, 12.3, 13.1),
  ][i];
/** The same for the lines that join the plan to the finished page. */
export const linkAt = (T: number) => ease(T, 12.45, 13.0);

/** The view: its center, width and height. It rises as the first sheet goes up. */
export const viewAt = (T: number) => ({
  cx: 39,
  cy: mix(-24, -56, ease(T, 2.3, 3.5)),
  w: 352,
  h: 352 * 0.8,
});
