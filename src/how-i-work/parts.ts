/**
 * Draws each part of the board as SVG markup, from the positions in layout.ts.
 * Every function depends only on what it is given.
 */
import * as kit from "./kit";
import type { Placement, Footprint, Point, Point3 } from "./kit";
import * as layout from "./layout";

/** Turns a point on the plan into a world point: on the board, or on a tilted sheet. */
type Placer = (x: number, y: number) => Point3;
/** The colors of printed shapes, as the classes in how-i-work.css. */
type Print = "ink" | "mid" | "soft" | "paper" | "sun";

const plan = (
  x: number,
  y: number,
  w: number,
  d: number,
  r = 0,
): Footprint => ({
  x,
  y,
  w,
  d,
  r,
});
const draw = (on: Placer, points: Point[], closed = true) =>
  kit.pathOf(
    points.map(([x, y]) => kit.iso(on(x, y))),
    closed,
  );
const shape = (on: Placer, p: Footprint) => draw(on, kit.ringOf(p, 5));
const printed = (print: Print, d: string, opacity = 1) => {
  if (opacity <= 0.01) return "";
  const fade = opacity < 0.995 ? ` opacity="${opacity.toFixed(2)}"` : "";
  return `<path class="board-${print}"${fade} d="${d}"/>`;
};

// ---------- Surfaces ----------

const level =
  (z: number): Placer =>
  (x, y) => [x, y, z];

function placementOf({ y, z, angle }: layout.SheetPose): Placement {
  const c = Math.cos((angle * Math.PI) / 180);
  const s = Math.sin((angle * Math.PI) / 180);
  return { o: [0, y, z], a: [0, s, c], u: [1, 0, 0], v: [0, c, -s] };
}
/** A point on a tilted sheet: `up` from its bottom edge, `above` its underside. */
export function onSheet(
  pose: layout.SheetPose,
  x: number,
  up: number,
  above = 0,
): Point3 {
  const { o, a, v } = placementOf(pose);
  return [x, o[1] - v[1] * up + a[1] * above, o[2] - v[2] * up + a[2] * above];
}
const tilted =
  (pose: layout.SheetPose, bottom: number, above: number): Placer =>
  (x, y) =>
    onSheet(pose, x, bottom - y, above);

const PAGE_BOTTOM = layout.BROWSER.y + layout.BROWSER.d;

// ---------- The page's design: plan, sketch, blocks and finished page ----------

const SOLID_INK: layout.BlockId[] = ["title-1", "title-2", "button"];

/** What is printed on a block. Plan, block and page all draw the same marks. */
function details(
  b: (typeof layout.BLOCKS)[number],
  on: Placer,
): [Print, string][] {
  const pill = (x: number, y: number, w: number, d: number, r?: number) =>
    shape(on, plan(b.x + x, b.y + y, w, d, r ?? Math.min(w, d) / 2));
  const polygon = (points: Point[]) =>
    draw(
      on,
      points.map(([x, y]) => [b.x + x, b.y + y]),
    );
  switch (b.id) {
    case "header":
      return [
        ["ink", pill(4, 2.75, 4, 4)],
        [
          "mid",
          pill(11, 3.5, 24, 2.5) +
            [112, 129, 146].map((x) => pill(x, 3.5, 13, 2.5)).join(""),
        ],
      ];
    case "button":
      return [["paper", pill(8, 3.4, 16, 2.2)]];
    case "picture":
      return [
        ["soft", pill(3, 3, b.w - 6, b.d - 6, 0.8)],
        ["sun", draw(on, kit.circleRing(b.x + 60, b.y + 9.5, 3.4, 24))],
        [
          "mid",
          polygon([
            [34, 28],
            [50, 13.5],
            [66, 28],
          ]),
        ],
        [
          "ink",
          polygon([
            [10, 28],
            [30, 8.5],
            [50, 28],
          ]),
        ],
      ];
    case "footer":
      return [
        [
          "mid",
          pill(4, 1.9, 36, 2.2) +
            [140, 148, 156].map((x) => pill(x, 1.9, 5, 2.2)).join(""),
        ],
      ];
    case "card-1":
    case "card-2":
    case "card-3":
      return [
        ["soft", pill(4, 3.5, b.w - 8, 7.5, 1)],
        ["mid", pill(4, 13.4, 36, 2.4) + pill(4, 17.6, 24, 2.4)],
      ];
    default:
      return [];
  }
}
const detailLines = (b: (typeof layout.BLOCKS)[number], on: Placer) =>
  kit.lineSvg(
    details(b, on)
      .map(([, d]) => d)
      .join(""),
    "mid",
  );

/** The browser window round the page: a line under its bar, and three dots. */
function browser(on: Placer) {
  const { x, y, w } = layout.BROWSER;
  const under = y + layout.CHROME;
  return {
    bar: draw(
      on,
      [
        [x, under],
        [x + w, under],
      ],
      false,
    ),
    dots: [6, 12, 18]
      .map((dx) =>
        draw(on, kit.circleRing(x + dx, y + layout.CHROME / 2, 1.45, 16)),
      )
      .join(""),
  };
}

/** The exact plan. */
function ruled(on: Placer) {
  const { bar, dots } = browser(on);
  return (
    kit.lineSvg(shape(on, layout.BROWSER) + bar, "mid") +
    kit.lineSvg(dots, "mid") +
    layout.BLOCKS.map(
      (b) => detailLines(b, on) + kit.lineSvg(shape(on, b), "hi"),
    ).join("")
  );
}

/**
 * The same page by hand: four loose strokes for a box, waves for text, a
 * zigzag for a title. The wobble comes from a fixed list of numbers that only
 * looks random, so every redraw gives the same sketch. The order of the
 * strokes matters: each one takes the next numbers from the list.
 */
function sketched(on: Placer) {
  let seed = 7;
  const wobble = (size: number) => {
    seed = (seed * 16807) % 2147483647;
    return ((seed / 2147483647) * 2 - 1) * size;
  };
  let out = "";
  const stroke = (count: number, at: (i: number) => Point) => {
    out += draw(
      on,
      Array.from({ length: count }, (_, i) => at(i)),
      false,
    );
  };
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / length;
    const ny = (x1 - x0) / length;
    const p = wobble(3);
    const q = wobble(3);
    const bow = Math.min(0.9, 0.15 + length * 0.012);
    stroke(15, (i) => {
      const t = i / 14;
      const off = bow * (Math.sin(t * 4 + p) + 0.45 * Math.sin(t * 8.5 + q));
      return [x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off];
    });
  };
  const box = (x: number, y: number, w: number, d: number, loose: number) => {
    const near = (px: number, py: number): Point => [
      px + wobble(loose),
      py + wobble(loose),
    ];
    const a = near(x, y);
    const b = near(x + w, y);
    const c = near(x + w, y + d);
    const e = near(x, y + d);
    const over = loose * 1.2; // each stroke runs past its corner
    line(a[0] - over, a[1], b[0] + over, b[1]);
    line(b[0], b[1] - over, c[0], c[1] + over);
    line(c[0] + over, c[1], e[0] - over, e[1]);
    line(e[0], e[1] + over, a[0], a[1] - over);
  };
  const wave = (x: number, y: number, w: number, height = 1, step = 5) =>
    stroke(Math.round(w) + 1, (i) => [
      x + i,
      y + height * Math.sin((i / step) * Math.PI * 2) + wobble(0.15),
    ]);
  const zigzag = (x: number, y: number, w: number, d: number, step: number) =>
    stroke(Math.floor(w / step) + 1, (i) => [
      x + i * step + wobble(0.5),
      y + (i % 2 ? d : 0) + wobble(0.6),
    ]);
  const loop = (x: number, y: number, r: number) =>
    stroke(27, (i) => {
      const angle = (i / 22) * Math.PI * 2;
      const reach = r * (1 + 0.012 * i);
      return [x + reach * Math.cos(angle) * 1.1, y + reach * Math.sin(angle)];
    });

  const { x, y, w, d } = layout.BROWSER;
  box(x + 1, y + 1.5, w - 3, d - 2, 1.6);
  line(x, y + 7.6, x + w - 1, y + 6.8);
  for (const at of [6, 12.5, 18]) loop(x + at, y + 4.4, 1.3);

  for (const b of layout.BLOCKS) {
    const bx = b.x + wobble(2.4);
    const by = b.y + wobble(1);
    if (b.id === "title-1" || b.id === "title-2") {
      zigzag(bx, by + 0.6, b.w + wobble(5), b.d - 1.6, 2.6);
      continue;
    }
    box(bx, by, b.w + wobble(2), b.d, b.d < 12 ? 0.9 : 1.5);
    switch (b.id) {
      case "header":
        loop(bx + 6, by + 5, 2);
        wave(bx + 12, by + 5, 22);
        for (const dx of [112, 129, 146]) wave(bx + dx, by + 4.6, 12, 0.8, 4);
        break;
      case "button":
        wave(bx + 8, by + 4.6, 15, 0.9, 4);
        break;
      case "picture":
        line(bx + 7, by + 27, bx + 29, by + 7);
        line(bx + 28, by + 6, bx + 50, by + 28);
        line(bx + 38, by + 17, bx + 49, by + 11);
        line(bx + 48, by + 11, bx + 68, by + 27);
        loop(bx + 62, by + 9, 3.6);
        zigzag(bx + 19, by + 25, 18, -5, 2.2);
        break;
      case "footer":
        wave(bx + 5, by + 3, 34, 0.7, 5);
        wave(bx + 140, by + 3, 20, 0.7, 6);
        break;
      default: // the three cards
        zigzag(bx + 5, by + 4, b.w - 12, 6, 3.4);
        wave(bx + 5, by + 14.5, 34, 0.9);
        wave(bx + 5, by + 18.8, 22, 0.9);
    }
  }
  return kit.lineSvg(out, "hi", "board-pencil");
}

export function block(i: number, { base, h, dx, ink }: layout.BlockPose) {
  if (h < 0.05) return "";
  const b = { ...layout.BLOCKS[i], x: layout.BLOCKS[i].x + dx };
  const z = layout.PAPER + base;
  const on = level(z + h);
  return (
    kit.solidSvg(kit.slabOf(b, z, h, 5), {
      tone: "hi",
      crease: "lo",
      inner: SOLID_INK.includes(b.id) ? printed("ink", shape(on, b), ink) : "",
    }) +
    (ink < 1 ? detailLines(b, on) : "") +
    details(b, on)
      .map(([print, d]) => printed(print, d, ink))
      .join("")
  );
}

/** The finished page: one thin panel, turned about its bottom edge. */
export function page(pose: layout.PagePose) {
  if (!pose.on || pose.t < 0.03) return "";
  const F = placementOf(pose);
  const on = tilted(pose, PAGE_BOTTOM, pose.t);
  const standing = (p: Footprint) =>
    kit.ringOf(p, 5).map(([x, y]): Point => [x, y - PAGE_BOTTOM]);
  const { bar, dots } = browser(on);
  const panel =
    kit.solidSvg(kit.prismOf(F, standing(layout.BROWSER), 0, pose.t), {
      tone: "hi",
      crease: "mid",
      lit: pose.lit,
      inner:
        printed("paper", shape(on, layout.BROWSER)) + kit.lineSvg(bar, "mid"),
    }) + printed("ink", dots);
  if (!pose.lit) return panel;

  const contents = layout.BLOCKS.filter(({ id }) => id !== "button")
    .map(
      (b) =>
        (SOLID_INK.includes(b.id)
          ? printed("ink", shape(on, b))
          : kit.lineSvg(shape(on, b), "lo")) +
        details(b, on)
          .map(([print, d]) => printed(print, d))
          .join(""),
    )
    .join("");

  // The page's button stands out a little, and the pointer comes in to press it.
  const button = layout.BLOCKS.find(({ id }) => id === "button")!;
  const top = pose.t + 0.1 + 1.5 * pose.raise * (1 - 0.85 * pose.press);
  const onButton = tilted(pose, PAGE_BOTTOM, top);
  const raised =
    kit.solidSvg(kit.prismOf(F, standing(button), pose.t, top), {
      tone: "hi",
      crease: "none",
      inner: printed("ink", shape(onButton, button)),
    }) + printed("paper", details(button, onButton)[0][1]);
  if (pose.hand <= 0.01) return panel + contents + raised;

  const x = button.x + 25 + 46 * (1 - pose.hand);
  const y = button.y + 5.4 + 34 * (1 - pose.hand);
  const pointer = [
    [0, 0],
    [0, 12.5],
    [3, 9.8],
    [5.1, 14.4],
    [7.2, 13.4],
    [5.2, 9],
    [9.2, 8.8],
  ].map(([u, v]): Point => [x + u * 0.95, y + v * 0.95]);
  const opacity = Math.min(1, pose.hand * 3).toFixed(2);
  return `${panel}${contents}${raised}<path class="board-hand" opacity="${opacity}" d="${draw(onButton, pointer)}"/>`;
}

// ---------- Sheets ----------

/** The faint layout grid on the tracing film. */
function filmGrid(on: Placer) {
  const { x, y, w, d } = layout.SHEET;
  const down = [-84, -32, -26, 26, 32, 84].map((at): Point[] => [
    [at, y],
    [at, y + d],
  ]);
  const across = [-42, -32.5, -28.5, 2.5, 7, 29.5, 34, 40].map(
    (at): Point[] => [
      [x, at],
      [x + w, at],
    ],
  );
  const lines = [...down, ...across].map((line) => draw(on, line, false));
  return kit.lineSvg(lines.join(""), "lo", "board-light");
}

/** The sketch or the film, lifted off the board. */
export function sheet(pose: layout.SheetPose, kind: "sketch" | "film") {
  const ring = kit
    .ringOf(layout.SHEET, 2)
    .map(([x, y]): Point => [x, y - layout.SHEET_BOTTOM]);
  const on = tilted(pose, layout.SHEET_BOTTOM, layout.PAPER);
  return (
    kit.solidSvg(kit.prismOf(placementOf(pose), ring, 0, layout.PAPER), {
      tone: "hi",
      crease: "none",
      className: `board-${kind}`,
    }) + (kind === "film" ? filmGrid(on) + ruled(on) : sketched(on))
  );
}

/** The sheet on the board, with the plan the blocks rise from. */
export const boardSheet = () =>
  kit.solidSvg(kit.slabOf(layout.SHEET, 0, layout.PAPER, 2), {
    tone: "hi",
    crease: "none",
  }) + `<g>${ruled(level(layout.PAPER))}</g>`;

/**
 * The film while it lies flat. The rule hides the seam between its two
 * halves: exact lines behind the rule, the sketch showing through in front.
 */
export function flatFilm() {
  const on = level(layout.FILM + layout.PAPER);
  return (
    kit.solidSvg(kit.slabOf(layout.SHEET, layout.FILM, layout.PAPER, 2), {
      tone: "hi",
      crease: "none",
      className: "board-film",
    }) +
    filmGrid(on) +
    `<clipPath id="board-exact"><path data-live="exact"/></clipPath>` +
    `<clipPath id="board-rough"><path data-live="rough"/></clipPath>` +
    `<g clip-path="url(#board-rough)"><g data-live="trace">${sketched(on)}</g></g>` +
    `<g clip-path="url(#board-exact)">${ruled(on)}</g>`
  );
}
const band = (from: number, to: number) =>
  kit.onTop(
    [
      [-130, from],
      [130, from],
      [130, to],
      [-130, to],
    ],
    layout.PAPER,
    true,
  );
export const exactArea = (rule: number) => band(-90, rule + 0.5);
export const roughArea = (rule: number) => band(rule + 0.5, 80);

// ---------- Tools ----------

export const lip = () =>
  kit.solidSvg(
    kit.slabOf(
      plan(
        layout.STAND.x,
        layout.STAND.lip.y,
        layout.STAND.w,
        layout.STAND.lip.d,
        0.5,
      ),
      layout.STEPS[2].h,
      layout.STAND.lip.h,
      2,
    ),
    { tone: "mid", crease: "lo" },
  );

export function note(i: number, pose: layout.NotePose) {
  const { w, d, h, r } = layout.NOTE;
  const c = Math.cos((pose.turn * Math.PI) / 180);
  const s = Math.sin((pose.turn * Math.PI) / 180);
  const turned = ([u, v]: Point): Point => [
    pose.x + u * c - v * s,
    pose.y + u * s + v * c,
  ];
  const on = level(pose.z + h);
  const put = (points: Point[], closed = true) =>
    draw(on, points.map(turned), closed);
  const bar = (x: number, y: number, length: number) =>
    put(kit.ringOf(plan(x, y, length, 1.8, 0.9), 3));
  const mark = (points: Point[], extra = "") =>
    `<path class="board-mark"${extra} d="${put(points, false)}"/>`;

  const ring = kit.ringOf(plan(-w / 2, -d / 2, w, d, r), 2).map(turned);
  const paper = kit.solidSvg(kit.extrude(ring, pose.z, h), {
    tone: "hi",
    crease: "none",
    className: "board-note",
  });

  if (layout.NOTES[i].question) {
    const hook = Array.from({ length: 13 }, (_, j): Point => {
      const angle = Math.PI * (1.05 + (j / 12) * 1.3);
      return [-6 + 3 * Math.cos(angle), -2.4 + 3 * Math.sin(angle)];
    });
    return (
      paper +
      mark([...hook, [-6, 2.6]]) +
      printed("ink", put(kit.circleRing(-6, 5.4, 0.85, 10))) +
      printed("mid", bar(1.5, -3.6, 9) + bar(1.5, 1.4, 6))
    );
  }
  const tick: Point[] = [
    [-9, -0.8],
    [-7.4, 1.2],
    [-4.2, -3.2],
  ];
  return (
    paper +
    kit.lineSvg(put(kit.ringOf(plan(-10.5, -4, 7, 7, 0.8), 2)), "hi") +
    printed(
      "mid",
      bar(0, -4, [10, 8, 11, 9][i]) + bar(0, 1.2, [7, 10, 6, 8][i]),
    ) +
    (pose.tick > 0.02 ? mark(tick, ` opacity="${pose.tick.toFixed(2)}"`) : "")
  );
}

/** The set square: three mitred bars. Its long straight edge faces the page. */
export function square() {
  const { long, wide, bar, y, h } = layout.SQUARE;
  // The hole is the same triangle, shrunk around the center of its inner circle.
  const radius = (long + wide - Math.hypot(long, wide)) / 2;
  const shrink = (radius - bar) / radius;
  const [cx, cy] = [radius, y - radius];
  const edge: Point[] = [
    [0, y],
    [0, y - long],
    [wide, y],
  ];
  const hole = edge.map(([px, py]): Point => [
    cx + (px - cx) * shrink,
    cy + (py - cy) * shrink,
  ]);
  const bars = [
    [1, 2],
    [0, 1],
    [2, 0],
  ].map(([a, b]) =>
    kit.solidSvg(kit.extrude([edge[a], edge[b], hole[b], hole[a]], 0, h), {
      tone: "faint",
      crease: "none",
    }),
  );
  return (
    bars.join("") +
    kit.lineSvg(
      kit.extrude(edge, 0, h).outline +
        kit.onTop(edge, h, true) +
        kit.onTop(hole, h, true),
      "hi",
    )
  );
}

/** The sliding rule, drawn with its drawing edge at y = 0. */
export function rule() {
  const { x, w, d, z, h } = layout.RULE;
  const top = z + h;
  const { minor, major } = kit.topTicks(-90, 90, 6, 5, top, [1.8, 3.2]);
  const groove = kit.segment([x, d - 3, top], [x + w, d - 3, top]);
  const knobs = layout.RAILS.map((rail) => {
    const at: Point = [rail + 1.5, d / 2];
    return (
      kit.solidSvg(kit.cylinder(at, 3, top, 2.2, 24), { tone: "hi" }) +
      kit.lineSvg(
        kit.onTop(kit.circleRing(...at, 1.5, 16), top + 2.2, true),
        "lo",
      )
    );
  });
  return (
    kit.solidSvg(kit.slabOf(plan(x, 0, w, d, 1), z, h, 3), {
      tone: "hi",
      crease: "lo",
      inner: kit.lineSvg(groove, "lo"),
    }) +
    kit.lineSvg(minor, "lo") +
    kit.lineSvg(major, "mid") +
    knobs.join("")
  );
}

/** The pencil's outline from tip to end, as [distance from the tip, radius]. */
const PENCIL_PROFILE: Point[] = [
  [0, 0.3],
  [2, 0.5],
  [2, 0.9],
  [8, layout.PENCIL.r],
  [22, layout.PENCIL.r],
  [22, 1.8],
  [46, 1.8],
  [46, 1.4],
  [layout.PENCIL.len, 1.4],
];
export function pencil({ tip, axis }: layout.PencilPose) {
  const F = kit.frameAlong(tip, axis);
  return kit.solidSvg(kit.turned(PENCIL_PROFILE, F, 28), {
    tone: "hi",
    crease: "lo",
    inner: kit.lineSvg(kit.ribsOf(F, 9.5, 20.5, layout.PENCIL.r, 14), "lo"),
  });
}

// ---------- Guides, floor and view ----------

/**
 * Faint lines that join the same corner from sheet to sheet, and the plan on
 * the board to the page that came from it.
 */
export function guides(T: number) {
  const toFilm = layout.guideAt(1, T);
  const toPage = layout.linkAt(T);
  const pose = layout.pageAt(T);
  let out = "";
  const run = (from: Point3, to: Point3, part: number) => {
    if (part <= 0.01) return;
    const reach = (i: number) => from[i] + (to[i] - from[i]) * part;
    out += kit.segment(from, [reach(0), reach(1), reach(2)]);
  };
  for (const right of [false, true]) {
    const sx = right
      ? layout.SHEET.x + layout.SHEET.w - 0.4
      : layout.SHEET.x + 0.4;
    const fx = right
      ? layout.BROWSER.x + layout.BROWSER.w - 0.6
      : layout.BROWSER.x + 0.6;
    const fy = layout.BROWSER.y + 0.6;
    const sketch = onSheet(
      layout.sketchAt(T),
      sx,
      layout.SHEET.d - 0.4,
      layout.PAPER,
    );
    const film = onSheet(
      layout.filmAt(T),
      sx,
      layout.SHEET.d - 0.4,
      layout.PAPER,
    );
    const page = onSheet(pose, fx, PAGE_BOTTOM - fy, layout.PANEL);
    run(sketch, film, toFilm);
    run(film, page, toPage);
    run([fx, fy, layout.PAPER], [fx, pose.y, layout.PAPER], toPage);
    if (toPage > 0.99) run([fx, pose.y, layout.PAPER], [fx, pose.y, pose.z], 1);
  }
  return kit.lineSvg(out, "mid", "board-axis");
}

/**
 * The drafting floor: a grid in the drawing's own perspective, and the board's
 * edges drawn on past its corners. All of it fades to plain page.
 */
export function ground() {
  const floor = -11;
  const x0 = layout.BOARD.x;
  const y0 = layout.BOARD.y;
  const x1 = x0 + layout.BOARD.w;
  const y1 = y0 + layout.BOARD.d;
  const [left, right] = [x0 - 260, x1 + 260];
  const [back, front] = [y0 - 260, y1 + 260];
  const grid = (step: number) => {
    let d = "";
    for (let n = -20; n <= 40; n++) {
      const x = x0 + n * step;
      const y = y0 + n * step;
      if (x >= left && x <= right)
        d += kit.segment([x, back, floor], [x, front, floor]);
      if (y >= back && y <= front)
        d += kit.segment([left, y, floor], [right, y, floor]);
    }
    return d;
  };
  const edges = [
    ...[y0, y1].map((y) => kit.segment([left, y, 0], [right, y, 0])),
    ...[x0, x1].map((x) => kit.segment([x, back, 0], [x, front, 0])),
    ...[x0, x1].map((x) => kit.segment([x, y0, -40], [x, y0, 190])),
  ].join("");

  const [cx, cy] = kit.iso([(x0 + x1) / 2, (y0 + y1) / 2, 0]);
  const size = (value: number) => (value * kit.SCALE).toFixed(1);
  // The fade is in the strokes. A mask would look the same, but is much slower
  // to redraw in Safari. how-i-work.css gives the stops each line's color.
  const fade = (id: string, rx: number, ry: number, dy: number) =>
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx.toFixed(1)} ${(cy + dy * kit.SCALE).toFixed(1)}) scale(${size(rx)} ${size(ry)})">` +
    `<stop offset=".45"/><stop offset=".75" stop-opacity=".4"/><stop offset="1" stop-opacity="0"/></radialGradient>`;
  return (
    `<defs>${fade("board-grid", 225, 112, 0)}${fade("board-major", 225, 112, 0)}${fade("board-construction", 235, 150, -34)}</defs>` +
    `<path class="board-grid" stroke="url(#board-grid)" d="${grid(17)}"/>` +
    `<path class="board-grid board-major" stroke="url(#board-major)" d="${grid(85)}"/>` +
    `<path class="board-construction" stroke="url(#board-construction)" d="${edges}"/>`
  );
}

/** The SVG's viewBox: x, y, width and height. */
export function viewBox(T: number) {
  const { cx, cy, w, h } = layout.viewAt(T);
  return [cx - w / 2, cy - h / 2, w, h]
    .map((value) => (value * kit.SCALE).toFixed(1))
    .join(" ");
}
