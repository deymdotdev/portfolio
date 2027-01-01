/*
 * The pencil sketch of the room behind the owner, made from the edges that were
 * traced in the photo (public/portrait/sketch.json). Everything here is in the
 * portrait's units: x runs right and y down from the top left corner of its
 * box, whose width in units is below. The files hold the photo and its
 * edges mirrored, so that the owner faces the headline.
 */

/** What sketch.json holds: the traced edges, clearest first. */
export interface TracedRoom {
  /** Each edge as x, y, x, y and so on, then how clear it is (0 to 1) and its length. */
  curves: [points: number[], clearness: number, length: number][];
  /** The long straight edges, from one end to the other. */
  lines: [x1: number, y1: number, x2: number, y2: number][];
}

/** One pencil stroke, as the attributes of its <path>. */
export interface Stroke {
  path: string;
  width: number;
  opacity: number;
  /** When it starts to be drawn, in ms. */
  delay: number;
}

/*
 * The sizes that the code shares with portrait.css. Their one home is here:
 * Portrait.tsx hands them to the styles as --box-width, --picture-top and so on.
 */

/** How wide the portrait's box is, in units. This makes a unit what it is. */
export const boxWidth = 280;

/**
 * The part of the photo that shows: where it starts and how high it is, in
 * units. It sits `raised` px higher than the hero's words.
 */
export const picture = { top: -50, height: 422, raised: 24 };

/** How wide and high a marker of the sketch is with its crossing lines, in px. */
export const markerSize = 15;

/**
 * The sheet the sketch is drawn on: how far it reaches left of x = 0 and above
 * y = 0, and its size.
 */
export const sheet = { left: 200, top: 150, width: 670, height: 524 };

/** Where lines of the room really cross: each gets a marker. */
export const markers = [
  { x: 283, y: 40 },
  { x: 89, y: 40 },
  { x: 186, y: -57 },
  { x: -83, y: 150 },
  { x: 15, y: 119 },
];

/** How strong the whole sketch is, and how much thinner that makes its lines. */
const strength = 0.55;
const thinning = 0.82;

/** Where the photo's receding lines meet. */
export const vanishingPoint = { x: 165.2, y: 98 };

/**
 * Draws the room by hand, so to speak: clear edges get a second pass beside the
 * first, and straight lines run on past their corners. `long` strokes fade out
 * a little further from the photo than the `fine` ones.
 */
export function drawRoom({ curves, lines }: TracedRoom) {
  // The prototype's seed and the order of its steps, kept on purpose: another
  // seed or order draws other strokes than the ones the owner approved.
  const random = seededRandom(12 * 7919);
  const wobble = (most: number) => (random() - 0.5) * 2 * most;
  const guides: Stroke[] = [];
  const firm: Stroke[] = [];
  const fine: Stroke[] = [];

  function addCurve(
    points: number[],
    offset: number,
    width: number,
    opacity: number,
  ) {
    const dx = wobble(offset);
    const dy = wobble(offset);
    const corners: string[] = [];
    for (let i = 0; i < points.length; i += 2) {
      corners.push(at(points[i] + dx, points[i + 1] + dy));
    }
    const delay = 0.25 + 0.6 * random();
    fine.push(stroke(`M${corners.join("L")}`, width, opacity, delay));
  }
  for (const [points, clearness, length] of curves) {
    addCurve(points, 0, 0.55 + 0.35 * clearness, 0.42 + 0.45 * clearness);
    if (length > 24) addCurve(points, 0.9, 0.45, 0.3 + 0.2 * clearness);
  }

  lines.forEach(([x1, y1, x2, y2], index) => {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [alongX, alongY] = [(x2 - x1) / length, (y2 - y1) / length];
    /** A point `along` the line from its start, and `beside` it. */
    const point = (along: number, beside: number) => ({
      x: x1 + alongX * along - alongY * beside,
      y: y1 + alongY * along + alongX * beside,
    });
    /** A hand-drawn line: not quite on the edge, and bent by a hair. */
    function ruled(from: number, to: number, offset: number) {
      const start = point(from, wobble(offset));
      const end = point(to, wobble(offset));
      const bend = wobble(length * 0.0018);
      const middle = at(
        (start.x + end.x) / 2 - alongY * bend,
        (start.y + end.y) / 2 + alongX * bend,
      );
      return `M${at(start.x, start.y)}Q${middle} ${at(end.x, end.y)}`;
    }

    const past = 6 + random() * 12;
    const pastEnd = past * (0.6 + random());
    const firstDelay = 0.12 + 0.3 * random();
    firm.push(
      stroke(ruled(-past, length + pastEnd, 0.4), 0.55, 0.5, firstDelay),
    );
    // The clearest lines come first. 46 are gone over once more, and 26 carried
    // on as guides: the prototype's counts, which the owner approved.
    if (index < 46) {
      const from = length * 0.05 * random();
      const to = length * (1 - 0.08 * random());
      const delay = 0.2 + 0.4 * random();
      firm.push(stroke(ruled(from, to, 0.6), 0.95, 0.62, delay));
    }
    if (index < 26) {
      const from = -60 - random() * 60;
      const to = length + 60 + random() * 60;
      const delay = 0.1 * random();
      guides.push(stroke(ruled(from, to, 0.3), 0.45, 0.3, delay));
    }
  });

  // Two fans of perspective lines, one to each side of the owner.
  for (const first of [-34, 146]) {
    for (let angle = first; angle <= first + 68; angle += 7.5) {
      const turn = ((angle + wobble(1)) * Math.PI) / 180;
      const near = 74 + random() * 40;
      const far = 210 + random() * 130;
      const on = (distance: number) =>
        at(
          vanishingPoint.x + Math.cos(turn) * distance,
          vanishingPoint.y + Math.sin(turn) * distance,
        );
      const delay = 0.12 * random();
      guides.push(stroke(`M${on(near)}L${on(far)}`, 0.45, 0.3, delay));
    }
  }

  return { long: [...guides, ...firm], fine };
}

function stroke(
  path: string,
  width: number,
  opacity: number,
  seconds: number,
): Stroke {
  return {
    path,
    width: width * thinning,
    opacity: opacity * strength,
    delay: seconds * 1000,
  };
}

function at(x: number, y: number) {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

/** Random numbers from 0 to 1, the same ones on every visit. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
