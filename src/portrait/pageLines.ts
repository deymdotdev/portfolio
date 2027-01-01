/*
 * The page lines: the room's lines, carried on from the portrait through the
 * first screen. Like the sketch, they are in the portrait's units: x runs right
 * and y down from the top left corner of its box, 280 units wide. They fit what
 * was measured on the page (useFirstScreen.ts), so they end at the cards'
 * corners at every width.
 */
import { vanishingPoint } from "./sketch";

type Point = readonly [x: number, y: number];

/** The parts of the page the lines have to fit, in the portrait's units. */
export interface FirstScreen {
  /** How many pixels a unit is. */
  unit: number;
  /** The page's own edges. */
  left: number;
  right: number;
  top: number;
  /** The column the hero's words are in. */
  words: { left: number; right: number };
  /** The top edge of the project cards, and their corners in view, from left to right. */
  cards: { top: number; corners: number[] };
  /** The boxes of the words and buttons above the cards. */
  texts: { x: number; y: number; width: number; height: number }[];
}

/** One page line, as the attributes of its <path>. */
export interface PageLine {
  path: string;
  /** In px. */
  width: number;
  /** Where its gradient starts and ends, and how strong it is on the way. */
  from: Point;
  to: Point;
  stops: [offset: number, strength: number][];
}

/** How far a line runs that fades out on its way to the window's edge. */
const shareOfTheWay = 0.6;
/** A straight line starts this far inside the picture, and is at full strength at its edge. */
const overlap = 52;

/** The photo's own uprights that carry on towards the top: two points of each. */
const uprights: [Point, Point][] = [
  [
    [340.2, 33.7],
    [336.4, -97.5],
  ],
  [
    [319.4, 33.7],
    [316.3, -97.5],
  ],
  [
    [16, 33.7],
    [18, -97.5],
  ],
];

/** The arch behind the owner: its rings, and the larger ones that come towards the viewer. */
const arch = {
  centre: [186, 40] as Point,
  rings: [64, 69, 79, 87, 97],
  larger: [
    { centre: [192, 24] as Point, radius: 124, strength: 0.62, width: 0.9 },
    { centre: [193, 19] as Point, radius: 132, strength: 0.42, width: 0.7 },
    { centre: [203, -6] as Point, radius: 175, strength: 0.42, width: 0.9 },
    { centre: [205, -13] as Point, radius: 185, strength: 0.28, width: 0.7 },
  ],
};

/** The card lines come last, so that the others keep their place when a card moves out of view. */
export function drawPageLines(screen: FirstScreen): PageLine[] {
  return [
    ...drawArch(screen), // it never reaches the words
    ...[
      ...drawFloor(screen),
      ...drawUprights(screen),
      ...drawSightLines(screen),
      ...drawWallUprights(screen),
      ...drawCardLines(screen),
    ].map((line) => fadeAroundWords(line, screen)),
  ];
}

/**
 * Puts the fade around words into a straight line's own gradient, as a step
 * every 8px. A blurred mask over all lines would do the same, but Safari then
 * draws half as many frames while the cards move, and Chrome blurs the lines
 * themselves in a wide window.
 */
function fadeAroundWords(line: PageLine, screen: FirstScreen): PageLine {
  const { from, to, stops } = line;
  const steps = Math.ceil((distance(from, to) * screen.unit) / 8);
  const even = range(0, steps, 1).map((step) => step / steps);
  const shares = even.map((share) =>
    shareNearWords(
      [
        from[0] + (to[0] - from[0]) * share,
        from[1] + (to[1] - from[1]) * share,
      ],
      screen,
    ),
  );
  if (Math.min(...shares) > 0.99) return line;
  return {
    ...line,
    stops: even.map((share, i) => [
      share,
      strengthAt(share, stops) * shares[i],
    ]),
  };
}

/** How strong a line is there, between the steps of its gradient. */
function strengthAt(share: number, stops: PageLine["stops"]) {
  const next = Math.max(
    1,
    stops.findIndex(([offset]) => offset >= share),
  );
  const [[start, first], [end, last]] = [stops[next - 1], stops[next]];
  return first + ((last - first) * (share - start)) / (end - start);
}

/**
 * How much of its strength a line keeps at a point: down to about 7% among
 * words, all of it away from them. The edge is 9px beside the words and 6px above and below
 * them, and as soft as a 9px blur.
 */
export function shareNearWords([x, y]: Point, { texts, unit }: FirstScreen) {
  /** From 0 outside a stretch to 1 inside it. */
  const inside = (at: number, start: number, length: number, room: number) =>
    soft(at - start + room / unit) - soft(at - start - length - room / unit);
  /** The curve of a blurred edge, near enough. */
  const soft = (past: number) => 1 / (1 + Math.exp((-1.7 * past * unit) / 9));
  return texts.reduce(
    (share, text) =>
      share *
      (1 -
        0.93 *
          inside(x, text.x, text.width, 9) *
          inside(y, text.y, text.height, 6)),
    1,
  );
}

/** The floor the cards stand on: a line from the vanishing point to each corner. */
function drawCardLines(screen: FirstScreen) {
  const { top, corners } = screen.cards;
  return corners.map((x) =>
    straight(...wayTo([x, top], screen), {
      strength: 0.85,
      width: 1,
      end: 0.6,
    }),
  );
}

/** Level lines across the floor, at equal steps in depth. */
function drawFloor(screen: FirstScreen) {
  const { left, right, cards } = screen;
  const { x, y: horizon } = vanishingPoint;
  const near = 1 / (cards.top - horizon);
  const deep = 1 / (pictureEdges(screen).bottom - horizon);
  return [0.24, 0.5, 0.77].flatMap((step) => {
    const depth = 1 / (deep + (near - deep) * step);
    const y = horizon + depth;
    const start = Math.max(left, x - 1.9 * depth);
    const end = Math.min(right, x + 1.9 * depth);
    const middle: Point = [(start + end) / 2, y];
    return [start, end].map((to) =>
      fading(middle, [to, y], { strength: 0.4, width: 0.7 }),
    );
  });
}

function drawUprights(screen: FirstScreen) {
  const { top } = pictureEdges(screen);
  const end = top + (screen.top - top) * shareOfTheWay;
  return uprights.map(([from, through]) =>
    straight(along(from, through, top), along(from, through, end), {
      strength: 0.6,
      width: 0.75,
    }),
  );
}

/**
 * Lines from the vanishing point that fade out on their way to the window's
 * edges: the ceiling's beams and the courses of the side wall. One that leaves
 * the picture too close to another, or to an upright, is left out.
 */
function drawSightLines(screen: FirstScreen) {
  const lines: PageLine[] = [];
  const taken = uprights.map(([from, through]) =>
    along(from, through, pictureEdges(screen).top),
  );
  for (const { to, apart, ...look } of [
    ...ceilingBeams(screen),
    ...wallCourses(screen),
  ]) {
    const [edge, far] = wayTo(to, screen);
    if (taken.some((other) => distance(other, edge) < apart)) continue;
    taken.push(edge);
    const end: Point = [
      edge[0] + (far[0] - edge[0]) * shareOfTheWay,
      edge[1] + (far[1] - edge[1]) * shareOfTheWay,
    ];
    lines.push(straight(edge, end, look));
  }
  return lines;
}

/** Over the words and beyond the picture. In pairs, as a beam has two edges. */
function ceilingBeams(screen: FirstScreen) {
  const { left, right, top, unit, words } = screen;
  const edges = pictureEdges(screen);
  const overWords = [
    [left, 12],
    [words.left, 14],
    [words.left + (edges.left - words.left) * 0.52, 16],
  ].flatMap(([x, width]) => [x, x + width / unit]);
  const beyond = [0.24, 0.29, 0.62, 0.68].map(
    (share) => edges.right + (right - edges.right) * share,
  );
  return [...overWords, ...beyond].map((x) => ({
    to: [x, top] as Point,
    strength: 0.62,
    width: 1,
    apart: 1.5,
  }));
}

/** The side wall needs some room right of the picture. */
function hasSideWall(screen: FirstScreen) {
  return screen.right - pictureEdges(screen).right > 40;
}

function wallCourses(screen: FirstScreen) {
  if (!hasSideWall(screen)) return [];
  const { right, top, cards } = screen;
  return [0, 0.17, 0.21, 0.4, 0.6, 0.8].map((share) => ({
    to: [right, top + (cards.top - top) * share] as Point,
    strength: share === 0 || share === 0.4 ? 0.6 : 0.48,
    width: 0.75,
    apart: 5,
  }));
}

/** They stand further apart as the wall comes closer. */
function drawWallUprights(screen: FirstScreen) {
  if (!hasSideWall(screen)) return [];
  const { right, top, cards } = screen;
  const { x, y: horizon } = vanishingPoint;
  const near = right - x;
  const deep = pictureEdges(screen).right - x;
  return [0.42, 0.8].flatMap((step) => {
    const away = 1 / (1 / deep + (1 / near - 1 / deep) * step);
    return [top, cards.top].map((end) =>
      fading(
        [x + away, horizon],
        [x + away, horizon + ((end - horizon) * away) / near],
        { strength: 0.36, width: 0.7 },
      ),
    );
  });
}

/** Strongest at its crown. It fades to nothing towards its feet. */
function drawArch({ top }: FirstScreen) {
  const { centre, rings, larger } = arch;
  const [x, y] = centre;
  const outermost = Math.max(...rings);
  const curves = [
    ...rings.map((radius) =>
      arc(centre, radius, 196, 344, {
        from: [x, y - radius],
        to: [x, y - radius * 0.2],
        strength: radius === outermost ? 0.95 : 0.7,
        width: radius === outermost ? 1.1 : 0.8,
      }),
    ),
    ...larger.map(({ centre: [x, y], radius, strength, width }) =>
      arc([x, y], radius, 202, 338, {
        from: [x, y - radius],
        to: [x, y - radius * 0.3],
        strength,
        width,
      }),
    ),
  ];
  // The cuts between its stones. Every third runs on.
  const cuts = range(204, 336, 12).map((angle) => {
    const runsOn = (336 - angle) % 36 === 0;
    return {
      path: `M${at(onCircle(centre, 69, angle))}L${at(onCircle(centre, runsOn ? 128 : 102, angle))}`,
      width: 0.75,
      from: onCircle(centre, 69, angle),
      to: onCircle(centre, runsOn ? 128 : 157, angle),
      stops: curveStops(0.7),
    };
  });
  const centreLine = {
    path: `M${at([x, -61])}V${Math.max(top, -187).toFixed(1)}`,
    width: 0.75,
    from: [x, -61] as Point,
    to: [x, top - 30] as Point,
    stops: curveStops(0.6),
  };
  return [...curves, ...cuts, centreLine];
}

/** Where the way from the vanishing point to `end` leaves the picture, and `end`. */
function wayTo(end: Point, screen: FirstScreen): [Point, Point] {
  const { x, y } = vanishingPoint;
  const [dx, dy] = [end[0] - x, end[1] - y];
  const { left, right, top, bottom } = pictureEdges(screen);
  const side = dx < 0 ? left : right;
  const level = dy < 0 ? top : bottom;
  const share = Math.min(
    dx === 0 ? Infinity : (side - x) / dx,
    dy === 0 ? Infinity : (level - y) / dy,
  );
  return [[x + dx * share, y + dy * share], end];
}

/**
 * Where the lines leave the picture. Its sides are the end of the words' column
 * and, at most, x = 400. They leave it 24px below its own top and bottom, which
 * are at y = -50 and 372.
 */
function pictureEdges({ words, right, unit }: FirstScreen) {
  return {
    left: words.right + 14 / unit,
    right: Math.min(400, right),
    top: -50 + 24 / unit,
    bottom: 372 + 24 / unit,
  };
}

/** How strong a line is, as a share of the page lines' own opacity, and how wide in px. */
interface Look {
  strength: number;
  width: number;
}

/** A line that fades in over the picture's edge, and then out, or to `end` of its strength. */
function straight(
  edge: Point,
  end: Point,
  look: Look & { end?: number },
): PageLine {
  const length = distance(edge, end);
  const back = overlap / length;
  const from: Point = [
    edge[0] - (end[0] - edge[0]) * back,
    edge[1] - (end[1] - edge[1]) * back,
  ];
  const full = overlap / (overlap + length);
  return {
    path: `M${at(from)}L${at(end)}`,
    width: look.width,
    from,
    to: end,
    stops: [
      [0, 0],
      [full, look.strength],
      [full + (1 - full) * 0.45, look.strength * 0.52],
      [1, look.strength * (look.end ?? 0)],
    ],
  };
}

/** A line that is strongest where it starts and has faded out where it ends. */
function fading(from: Point, to: Point, { strength, width }: Look): PageLine {
  return {
    path: `M${at(from)}L${at(to)}`,
    width,
    from,
    to,
    stops: [
      [0, strength],
      [0.45, strength * 0.52],
      [1, 0],
    ],
  };
}

/** Part of a circle, clockwise. Angles are in degrees from the right, so 270 is the top. */
function arc(
  centre: Point,
  radius: number,
  start: number,
  end: number,
  { from, to, strength, width }: Look & { from: Point; to: Point },
): PageLine {
  const first = at(onCircle(centre, radius, start));
  const last = at(onCircle(centre, radius, end));
  return {
    path: `M${first}A${radius} ${radius} 0 0 1 ${last}`,
    width,
    from,
    to,
    stops: curveStops(strength),
  };
}

/** The arch's lines fade more slowly than the straight ones. */
function curveStops(strength: number): PageLine["stops"] {
  return [
    [0, strength],
    [0.45, strength * 0.7],
    [1, 0],
  ];
}

function onCircle([x, y]: Point, radius: number, angle: number): Point {
  const turn = (angle * Math.PI) / 180;
  return [x + Math.cos(turn) * radius, y + Math.sin(turn) * radius];
}

/** The point at height y on the line through these two. */
function along([x1, y1]: Point, [x2, y2]: Point, y: number): Point {
  return [x1 + ((x2 - x1) * (y - y1)) / (y2 - y1), y];
}

function distance([x1, y1]: Point, [x2, y2]: Point) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function range(first: number, last: number, step: number) {
  const count = Math.round((last - first) / step) + 1;
  return Array.from({ length: count }, (_, index) => first + index * step);
}

function at([x, y]: Point) {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}
