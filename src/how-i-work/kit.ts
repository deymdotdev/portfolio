/**
 * The drawing kit: turns 3D shapes into SVG paths, seen from one fixed camera.
 *
 * Adapted from the Anatomy drawing kit, MIT License, Copyright (c) 2026 Ryan.
 * The full notice is public/anatomy-kit-license.txt, so it ships with the site.
 * Only what the How I work drawing uses is here, typed, and fixed to this
 * drawing's camera.
 *
 * The world: x runs across the board, y toward the viewer, z up. There is no
 * perspective: iso() turns a world point into a page point with a few
 * multiplications, and everything else builds on it. A solid is drawn as flat
 * shapes: a fill that hides what's behind it, a tone for each side by how it
 * faces the light, then its lines.
 */

export type Point = [x: number, y: number];
export type Point3 = [x: number, y: number, z: number];
/** A rounded rectangle on the floor, seen from above. */
export interface Footprint {
  x: number;
  y: number;
  w: number;
  d: number;
  r: number;
}
/** Where a tilted shape stands: its origin, the way it faces (a), and its own two directions. */
export interface Placement {
  o: Point3;
  a: Point3;
  u: Point3;
  v: Point3;
}
/** The SVG paths of one solid. */
interface SolidPaths {
  fill: string;
  outline: string;
  crease: string;
  top: string;
  /** The sides, sorted into four tones, dark to light. */
  shades: string[];
}

type Tone = "hi" | "mid" | "lo" | "faint";

const TAU = Math.PI * 2;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

// ---------- Camera ----------

const AZIMUTH = radians(70); // turned around the board
const ELEVATION = radians(30); // looking down at it
/** SVG units per world unit. */
export const SCALE = 1.45;

const sinA = Math.sin(AZIMUTH);
const cosA = Math.cos(AZIMUTH);
const sinE = Math.sin(ELEVATION);
const cosE = Math.cos(ELEVATION);

/** World point to page point. */
export function iso([x, y, z]: Point3): Point {
  return [
    (x * sinA - y * cosA) * SCALE,
    ((x * cosA + y * sinA) * sinE - z * cosE) * SCALE,
  ];
}

/** Points toward the viewer. A side is visible when it faces this way. */
const VIEW: Point3 = [cosA * cosE, sinA * cosE, sinE];
/** Points toward the light: from the left and above. */
const LIGHT = unit([-sinA, cosA, 1.2]);

// ---------- Paths ----------

const tenth = (value: number) => {
  const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return text === "-0" ? "0" : text;
};

export function pathOf(points: Point[], closed = false) {
  if (!points.length) return "";
  const line = points
    .map(([x, y], i) => `${i ? "L" : "M"}${tenth(x)} ${tenth(y)}`)
    .join("");
  return line + (closed ? "Z" : "");
}

/** A path through points that lie flat at height z. */
export const onTop = (points: Point[], z: number, closed = false) =>
  pathOf(
    points.map(([x, y]) => iso([x, y, z])),
    closed,
  );

export const segment = (from: Point3, to: Point3) =>
  pathOf([iso(from), iso(to)]);

/** An SVG transform that moves a finished shape through the world. */
export function moveBy(by: Point3) {
  const hundredth = (value: number) => Math.round(value * 100) / 100;
  const [x, y] = iso(by);
  return `translate(${hundredth(x)} ${hundredth(y)})`;
}

// ---------- Shapes on the floor ----------

/** The outline of a rounded rectangle, with `steps` points per quarter turn. */
export function ringOf({ x, y, w, d, r }: Footprint, steps: number): Point[] {
  const radius = Math.max(0, Math.min(r, w / 2, d / 2));
  const count = radius > 0 ? steps : 0;
  const corners = [
    [x + w - radius, y + radius, -90],
    [x + w - radius, y + d - radius, 0],
    [x + radius, y + d - radius, 90],
    [x + radius, y + radius, 180],
  ];
  return corners.flatMap(([cx, cy, start]) =>
    Array.from({ length: count + 1 }, (_, step): Point => {
      const angle = radians(start + (count ? (90 * step) / count : 45));
      return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
    }),
  );
}

export function circleRing(
  cx: number,
  cy: number,
  radius: number,
  steps: number,
) {
  return Array.from({ length: steps }, (_, step): Point => {
    const angle = (step / steps) * TAU;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

/** Ruler marks along x. Every fifth one, or every `every`th, is long. */
export function topTicks(
  from: number,
  to: number,
  step: number,
  every: number,
  z: number,
  [short, long]: [number, number],
) {
  let minor = "";
  let major = "";
  for (let i = Math.ceil(from / step); i * step <= to; i++) {
    const big = i % every === 0;
    const mark = segment([i * step, 0, z], [i * step, big ? long : short, z]);
    if (big) major += mark;
    else minor += mark;
  }
  return { minor, major };
}

// ---------- Geometry helpers ----------

function signedArea(points: Point[]) {
  return points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0);
}

/** The same points, always listed in the same turning direction. */
const oriented = (points: Point[]) =>
  signedArea(points) < 0 ? [...points].reverse() : points;

/** The tightest outline around a set of points, like a rubber band. */
function hullOf(points: Point[], tolerance = 1e-9) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2) {
        const [a, b] = out.slice(-2);
        const turn =
          (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        if (turn > tolerance) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/**
 * Neighbors around a closed ring that share a key, grouped into runs. Each run
 * lists point indexes, ending with the first point after it. Null is skipped.
 */
function runsOf<Key>(keys: (Key | null)[]) {
  const count = keys.length;
  const runs: { key: Key; run: number[] }[] = [];
  const start = keys.findIndex(
    (key, i) => key !== keys[(i + count - 1) % count],
  );
  let last: Key | null = null;
  for (let step = 0; step < count; step++) {
    const i = (Math.max(start, 0) + step) % count;
    const key = keys[i];
    if (key !== null) {
      if (step === 0 || key !== last) runs.push({ key, run: [i] });
      runs[runs.length - 1].run.push((i + 1) % count);
    }
    last = key;
  }
  return runs;
}

function dot(a: Point3, b: Point3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function unit(a: Point3): Point3 {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
}
const cross = (a: Point3, b: Point3): Point3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** How a tilted side faces the light, as a tone: 0 is darkest, 4 is the top's. */
const toneOf = (light: number) =>
  [0, 0.2, 0.42, 0.62].filter((edge) => light >= edge).length;

/** Collects the pieces of a tilted solid by tone. */
function toneBuckets() {
  const buckets: string[] = ["", "", "", "", ""];
  return {
    add: (tone: number, path: string) => (buckets[tone] += path),
    paths: () => ({ shades: buckets.slice(0, 4), top: buckets[4] }),
  };
}

// ---------- Solids ----------

/** A flat shape on the floor, pulled up by `height`. */
export function extrude(ring: Point[], z: number, height: number): SolidPaths {
  const count = ring.length;
  const next = (i: number) => (i + 1) % count;
  const turn = signedArea(ring) > 0 ? 1 : -1;
  const normals = ring.map(([ax, ay], i): Point => {
    const [bx, by] = ring[next(i)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return [(turn * (by - ay)) / length, (-turn * (bx - ax)) / length];
  });
  const seen = normals.map(([nx, ny]) => nx * cosA + ny * sinA > 1e-9);
  const top = ring.map(([x, y]) => iso([x, y, z + height]));
  const bottom = ring.map(([x, y]) => iso([x, y, z]));
  const line = (points: Point[], run: number[]) =>
    pathOf(run.map((i) => points[i]));

  let outline = "";
  let crease = "";
  const shades = ["", "", "", ""];
  for (const { run } of runsOf(seen.map((visible) => (visible ? null : true))))
    outline += line(top, run);
  for (const { run } of runsOf(seen.map((visible) => visible || null))) {
    crease += line(top, run);
    outline += line(bottom, run);
  }
  for (let i = 0; i < count; i++) {
    if (seen[(i + count - 1) % count] !== seen[i])
      outline += pathOf([top[i], bottom[i]]);
    if (!seen[i]) continue;
    const [nx, ny] = normals[i];
    const lit = (-nx * sinA + ny * cosA + 1) / 2;
    shades[Math.min(3, Math.max(0, Math.floor(lit * 4)))] += pathOf(
      oriented([top[i], top[next(i)], bottom[next(i)], bottom[i]]),
      true,
    );
  }
  return {
    fill: pathOf(hullOf([...top, ...bottom], 0), true),
    outline,
    crease,
    top: pathOf(oriented(top), true),
    shades,
  };
}

export const slabOf = (plan: Footprint, z: number, height: number, steps = 8) =>
  extrude(ringOf(plan, steps), z, height);

export const cylinder = (
  [cx, cy]: Point,
  radius: number,
  z: number,
  height: number,
  steps: number,
) => extrude(circleRing(cx, cy, radius, steps), z, height);

/** A flat shape at any tilt, from s0 to s1 along the way it faces. */
export function prismOf(
  F: Placement,
  polygon: Point[],
  s0: number,
  s1: number,
): SolidPaths {
  const ring = oriented(polygon);
  const n = ring.length;
  const at = (s: number, [x, y]: Point) =>
    iso([
      F.o[0] + F.a[0] * s + F.u[0] * x + F.v[0] * y,
      F.o[1] + F.a[1] * s + F.u[1] * x + F.v[1] * y,
      F.o[2] + F.a[2] * s + F.u[2] * x + F.v[2] * y,
    ]);
  const low = ring.map((point) => at(s0, point));
  const high = ring.map((point) => at(s1, point));
  const tones = toneBuckets();

  const seen = ring.map(([x0, y0], j) => {
    const [x1, y1] = ring[(j + 1) % n];
    const [p, q] = [y1 - y0, x1 - x0];
    const normal = unit([
      F.u[0] * p - F.v[0] * q,
      F.u[1] * p - F.v[1] * q,
      F.u[2] * p - F.v[2] * q,
    ]);
    const visible = dot(normal, VIEW) > 1e-6;
    if (visible)
      tones.add(
        toneOf(dot(normal, LIGHT)),
        pathOf([low[j], low[(j + 1) % n], high[(j + 1) % n], high[j]], true),
      );
    return visible;
  });

  const back: Point3 = [-F.a[0], -F.a[1], -F.a[2]];
  const ends = [
    { points: low, normal: back },
    { points: high, normal: F.a },
  ].filter(({ normal }) => dot(normal, VIEW) > 1e-6);
  for (const { points, normal } of ends)
    tones.add(toneOf(dot(normal, LIGHT)), pathOf(points, true));

  let crease = "";
  ring.forEach(([x, y], j) => {
    if (!seen[j]) return;
    const prev = (j - 1 + n) % n;
    const [ax, ay] = [x - ring[prev][0], y - ring[prev][1]];
    const [bx, by] = [ring[(j + 1) % n][0] - x, ring[(j + 1) % n][1] - y];
    const bend =
      (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1);
    // Only a real corner gets a line, not each small step of a rounded one.
    if (bend < Math.cos(0.35) && seen[prev])
      crease += pathOf([low[j], high[j]]);
    for (const { points } of ends)
      crease += pathOf([points[j], points[(j + 1) % n]]);
  });

  const outline = pathOf(hullOf([...low, ...high]), true);
  return { fill: outline, outline, crease, ...tones.paths() };
}

/** A placement for a round part that points along `axis`. */
export function frameAlong(o: Point3, axis: Point3): Placement {
  const a = unit(axis);
  const u = unit(cross(Math.abs(a[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], a));
  return { o, a, u, v: cross(a, u) };
}

/** A point on a round part: s along its axis, r from it, at an angle. */
function around(F: Placement, s: number, r: number, angle: number) {
  const c = Math.cos(angle);
  const n = Math.sin(angle);
  return iso([
    F.o[0] + F.a[0] * s + r * (c * F.u[0] + n * F.v[0]),
    F.o[1] + F.a[1] * s + r * (c * F.u[1] + n * F.v[1]),
    F.o[2] + F.a[2] * s + r * (c * F.u[2] + n * F.v[2]),
  ]);
}

/** How a round part is turned to the viewer: along its axis, and around it. */
const facingOf = (F: Placement) => {
  const u = dot(F.u, VIEW);
  const v = dot(F.v, VIEW);
  return {
    along: dot(F.a, VIEW),
    across: Math.hypot(u, v),
    phi: Math.atan2(v, u),
  };
};

/**
 * A round part, like one turned on a lathe. The profile lists [distance along
 * the axis, radius].
 */
export function turned(
  profile: Point[],
  F: Placement,
  steps: number,
): SolidPaths {
  const last = profile[profile.length - 1];
  const rows: Point[] = [[profile[0][0], 0], ...profile, [last[0], 0]];
  const { along, across, phi } = facingOf(F);
  const uV = dot(F.u, VIEW);
  const vV = dot(F.v, VIEW);
  const aL = dot(F.a, LIGHT);
  const uL = dot(F.u, LIGHT);
  const vL = dot(F.v, LIGHT);
  const circle = (s: number, r: number, count: number) =>
    Array.from({ length: count }, (_, j) => around(F, s, r, (j / count) * TAU));
  const rings = rows.map(([s, r]) => circle(s, r, steps));
  const tones = toneBuckets();

  // The sides between one ring and the next, joined where the tone is the same.
  for (let i = 0; i < rows.length - 1; i++) {
    const ds = rows[i + 1][0] - rows[i][0];
    const dr = rows[i + 1][1] - rows[i][1];
    const length = Math.hypot(ds, dr);
    const keys = Array.from({ length: steps }, (_, j) => {
      const middle = ((j + 0.5) / steps) * TAU;
      const c = Math.cos(middle);
      const n = Math.sin(middle);
      return ds * (c * uV + n * vV) - dr * along > 1e-6 * length
        ? toneOf((ds * (c * uL + n * vL) - dr * aL) / length)
        : null;
    });
    for (const { key, run } of runsOf(keys))
      tones.add(
        key,
        pathOf(
          oriented([
            ...run.map((j) => rings[i][j]),
            ...run.map((j) => rings[i + 1][j]).reverse(),
          ]),
          true,
        ),
      );
  }

  // A line at every change of slope, along the part of the ring that is seen
  // from both sides of it. A range holds the cosines of the visible angles.
  const range = (i: number): Point | null => {
    const ds = rows[i + 1][0] - rows[i][0];
    const dr = rows[i + 1][1] - rows[i][1];
    if (ds < 1e-9) return -dr * along > 1e-9 ? [-1, 1] : null;
    return [Math.max(-1, (dr * along) / (ds * across)), 1];
  };
  let crease = "";
  for (let i = 1; i < rows.length - 1; i++) {
    const before = range(i - 1);
    const after = range(i);
    if (!before || !after) continue;
    const low = Math.max(before[0], after[0]);
    if (low >= 1 - 1e-9) continue;
    const reach = low <= -1 ? Math.PI : Math.acos(low);
    const from = low <= -1 ? phi : phi - reach;
    const [s, r] = rows[i];
    const count = Math.max(2, Math.ceil((2 * reach * r * SCALE) / 1.5));
    crease += pathOf(
      Array.from({ length: count + 1 }, (_, j) =>
        around(F, s, r, from + (2 * reach * j) / count),
      ),
    );
  }

  const outline = pathOf(
    hullOf(rows.flatMap(([s, r]) => circle(s, r, steps))),
    true,
  );
  return { fill: outline, outline, crease, ...tones.paths() };
}

/** Lines along a straight round part, ending on a ring at each end. */
export function ribsOf(
  F: Placement,
  s0: number,
  s1: number,
  r: number,
  count: number,
) {
  const { across, phi } = facingOf(F);
  let out = "";
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU;
    if (across * Math.cos(angle - phi) >= 0.12)
      out += pathOf([around(F, s0, r, angle), around(F, s1, r, angle)]);
  }
  return out + ringLine(F, s0, r) + ringLine(F, s1, r);
}

/** The visible half of a ring, cut a hair short of the outline at both ends. */
function ringLine(F: Placement, s: number, r: number) {
  const { across, phi } = facingOf(F);
  const limit = 0.02 / across;
  if (limit >= 1) return "";
  const from = phi - Math.acos(limit);
  const to = phi + Math.acos(limit);
  const cut = (angle: number) => {
    const [ax, ay] = around(F, s, r, angle - 0.001);
    const [bx, by] = around(F, s, r, angle + 0.001);
    const speed = Math.hypot(bx - ax, by - ay) / 0.002;
    return Math.min((to - from) * 0.25, 0.3 / (speed || 1));
  };
  const start = from + cut(from);
  const span = to - cut(to) - start;
  const count = Math.max(
    2,
    Math.ceil((24 * span) / TAU),
    Math.ceil((span * r * SCALE) / 1.5),
  );
  return pathOf(
    Array.from({ length: count + 1 }, (_, j) =>
      around(F, s, r, start + (span * j) / count),
    ),
  );
}

// ---------- SVG markup ----------

export function lineSvg(d: string, tone: Tone, className = "") {
  if (!d) return "";
  const extra = className && ` ${className}`;
  return `<path class="iso-line${extra}" data-tone="${tone}" d="${d}"/>`;
}

/** A solid: fill, shaded sides, top, creases, whatever is drawn on it, outline. */
export function solidSvg(
  paths: SolidPaths,
  {
    tone,
    crease = "faint",
    lit = false,
    className = "",
    inner = "",
  }: {
    tone: Tone;
    crease?: Tone | "none";
    lit?: boolean;
    className?: string;
    inner?: string;
  },
) {
  const shades = paths.shades
    .map(
      (d, shade) =>
        d && `<path class="iso-shade" data-shade="${shade}" d="${d}"/>`,
    )
    .join("");
  const lines =
    crease === "none" ? "" : lineSvg(paths.crease, crease, "iso-crease");
  return (
    `<g class="iso-solid${className && ` ${className}`}"${lit ? ' data-lit=""' : ""}>` +
    `<path class="iso-fill" d="${paths.fill}"/>${shades}` +
    `<path class="iso-top" d="${paths.top}"/>${lines}${inner}` +
    `${lineSvg(paths.outline, tone, "iso-edge")}</g>`
  );
}
