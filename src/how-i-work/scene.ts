/**
 * The whole drawing, as one list of parts from back to front. SVG paints in
 * the order things are written, so this order is what makes a part in front
 * hide the parts behind it. Changing it makes parts overlap wrongly.
 */
import * as kit from "./kit";
import type { Footprint, Point } from "./kit";
import * as layout from "./layout";
import * as parts from "./parts";

const DISCOVER = 1;
const PLAN = 2;
const BUILD = 3;
const SHIP = 4;
const NO_PHASE = 0;

type Style = Partial<Parameters<typeof kit.solidSvg>[1]>;
const box = (plan: Footprint, z: number, h: number, style: Style = {}) =>
  kit.solidSvg(kit.slabOf(plan, z, h, 4), { tone: "mid", ...style });

/** One layer. Pointing at it or pressing it belongs to its phase. */
const layer = (phase: number, svg: string) =>
  `<g${phase ? ` data-phase="${phase}"` : ""}>${svg}</g>`;
/** A place that board.ts redraws or moves as the drawing plays. */
const live = (name: string, svg = "") => `<g data-live="${name}">${svg}</g>`;

function board() {
  const { x, y, w, d } = layout.BOARD;
  const feet: Point[] = [
    [x + 8, y + 8],
    [x + w - 8, y + 8],
    [x + 8, y + d - 8],
    [x + w - 8, y + d - 8],
  ];
  const front = y + d;
  const [left, right] = [x + 13, x + w - 13];
  const line = (from: Point, to: Point) => kit.onTop([from, to], 0);
  const planks = [-40, 0, 40].map((py) => line([left, py], [right, py]));
  const strips = [left, right].map(
    (px) =>
      line([px, y], [px, front]) + kit.segment([px, front, 0], [px, front, -7]),
  );
  return (
    // An SVG blur, not a CSS one: Safari ignores CSS blur inside an SVG.
    `<filter id="board-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>` +
    `<path class="iso-halo" filter="url(#board-blur)" d="${kit.slabOf(layout.BOARD, -11, 6).fill}"/>` +
    feet
      .map((foot) =>
        kit.solidSvg(kit.cylinder(foot, 6, -11, 4, 28), { tone: "mid" }),
      )
      .join("") +
    box(layout.BOARD, -7, 7, {
      tone: "hi",
      crease: "lo",
      className: "board-wood",
      inner:
        kit.lineSvg(planks.join(""), "lo") + kit.lineSvg(strips.join(""), "lo"),
    })
  );
}

const step = (n: number) => {
  const { y, d, h } = layout.STEPS[n];
  return box({ x: layout.STAND.x, y, w: layout.STAND.w, d, r: 0 }, 0, h, {
    tone: "hi",
    crease: "lo",
  });
};

/** The top step, and the two arms and the bar that lean like the sheets do. */
function stand() {
  const { seat, h } = layout.STEPS[0];
  const { arms, arm, reach, thick } = layout.STAND;
  const c = Math.cos((layout.LEAN * Math.PI) / 180);
  const s = Math.sin((layout.LEAN * Math.PI) / 180);
  const at = (up: number, behind: number): Point => [
    seat - c * up - s * behind,
    h + s * up - c * behind,
  ];
  const side: Point[] = [
    [seat, h],
    at(reach, 0),
    at(reach, thick),
    [seat - thick / s, h],
  ];
  const bar = [at(33, 0), at(40, 0), at(40, 2), at(33, 2)];
  const piece = (shape: Point[], from: number, to: number) =>
    kit.solidSvg(
      kit.prismOf(
        { o: [0, 0, 0], a: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
        shape,
        from,
        to,
      ),
      { tone: "mid", crease: "lo" },
    );
  const [left, right] = arms;
  return (
    step(0) +
    piece(side, left, left + arm) +
    piece(bar, left + arm, right) +
    piece(side, right, right + arm)
  );
}

const rail = (x: number) =>
  box(
    { x, y: layout.RAIL.y, w: layout.RAIL.w, d: layout.RAIL.d, r: 0.6 },
    0,
    layout.RAIL.h,
  );

/** The tray for the open question. Its back is behind the notes, its front is over them. */
function tray() {
  const { x, y, w, d, floor, h, wall } = layout.TRAY;
  const side = (plan: Omit<Footprint, "r">) =>
    box({ ...plan, r: 0 }, floor, h - floor, { crease: "lo" });
  const inside = { y: y + wall, w: wall, d: d - 2 * wall };
  return {
    back:
      box({ x, y, w, d, r: 0 }, 0, floor, { crease: "none" }) +
      side({ x, y, w, d: wall }) +
      side({ x, ...inside }),
    front:
      side({ x: x + w - wall, ...inside }) +
      side({ x, y: y + d - wall, w, d: wall }),
  };
}

const eraser = () =>
  box({ x: 157, y: 6, w: 18, d: 9, r: 1.2 }, 0, 3, {
    tone: "hi",
    crease: "lo",
  }) +
  kit.lineSvg(
    kit.segment([168, 6, 3], [168, 15, 3]) +
      kit.segment([168, 15, 3], [168, 15, 0]),
    "lo",
  );

export function scene() {
  const { back, front } = tray();
  return [
    layer(NO_PHASE, parts.ground()),
    layer(BUILD, board()),
    layer(SHIP, stand()),
    layer(SHIP, step(1)),
    layer(SHIP, step(2)),
    ...layout.RAILS.map((x) => layer(PLAN, rail(x))),
    layer(BUILD, parts.boardSheet()),
    // Parts that pass in front of or behind another part are here twice, and
    // only one of the two shows at a time.
    layer(SHIP, live("lip-under", parts.lip())),
    layer(DISCOVER, live("sketch-behind")),
    layer(PLAN, live("film-flat", parts.flatFilm())),
    layer(PLAN, live("film-up")),
    layer(SHIP, live("page")),
    ...layout.BLOCKS.map(({ id }) => layer(BUILD, live(id))),
    layer(SHIP, live("lip-over", parts.lip())),
    layer(BUILD, live("square", parts.square())),
    layer(PLAN, live("pencil-under")),
    layer(PLAN, live("rule", parts.rule())),
    layer(PLAN, live("pencil-over")),
    layer(DISCOVER, live("sketch-over")),
    layer(DISCOVER, back),
    ...layout.NOTES.map((_, i) => layer(DISCOVER, live(`note-${i}`))),
    layer(DISCOVER, front),
    layer(PLAN, eraser()),
    layer(NO_PHASE, `<g class="board-guide">${live("guides")}</g>`),
  ].join("");
}
