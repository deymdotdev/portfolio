/**
 * Puts the drawing on the page and keeps it up to date: it redraws the parts
 * that changed, draws the construction lines to the phase buttons, and lets
 * the other phases fade back while the visitor points at one.
 *
 * React renders the section and its words once. This code then works on those
 * elements directly, because the drawing changes up to 60 times a second.
 */
import * as kit from "./kit";
import type { Point, Point3 } from "./kit";
import * as layout from "./layout";
import * as parts from "./parts";
import { createPlayer, type Mode, type Playback } from "./player";
import { scene } from "./scene";

const SVG = "http://www.w3.org/2000/svg";

/** The click event of a button or of the drawing. */
type Press = Pick<MouseEvent, "detail">;

export function mountBoard({
  area,
  svg,
  lines,
  phases,
  onMode,
}: {
  /** Holds the drawing and the phases. The construction lines cross it. */
  area: HTMLElement;
  svg: SVGSVGElement;
  lines: SVGSVGElement;
  phases: HTMLElement[];
  onMode: (mode: Mode) => void;
}) {
  const cleanup = new AbortController();
  const { signal } = cleanup;
  let T = 0;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  svg.innerHTML = scene();
  const layers = [...svg.querySelectorAll<SVGElement>("[data-phase]")];
  const live = new Map(
    [...svg.querySelectorAll<SVGElement>("[data-live]")].map((el) => [
      el.dataset.live!,
      el,
    ]),
  );

  // ---------- Redrawing ----------

  /** What each live part was last drawn from, so an unchanged part is left alone. */
  const drawn = new Map<string, string>();
  function update(
    name: string,
    value: unknown,
    apply: (el: SVGElement) => void,
  ) {
    const key = JSON.stringify(value, (_, v: unknown) =>
      typeof v === "number" ? Math.round(v * 1000) / 1000 : v,
    );
    if (drawn.get(name) === key) return;
    drawn.set(name, key);
    apply(live.get(name)!);
  }
  /** Redraws a part from its pose. A null pose leaves its place empty. */
  const redraw = <Pose>(
    name: string,
    pose: Pose | null,
    markup: (pose: Pose) => string,
  ) =>
    update(name, pose, (el) => {
      el.innerHTML = pose === null ? "" : markup(pose);
    });
  const setAttribute = (name: string, attribute: string, value: string) =>
    update(name, value, (el) => el.setAttribute(attribute, value));
  const showIf = (name: string, visible: boolean) =>
    setAttribute(name, "display", visible ? "inline" : "none");

  function drawBoard() {
    const sketch = layout.sketchAt(T);
    const film = layout.filmAt(T);
    const filmUp = film.angle > 0;
    const behind = layout.sketchBehind(T);
    const rule = layout.ruleAt(T);
    const pencil = layout.pencilAt(T);
    const over = layout.pencilOver(T);
    const square = layout.squareAt(T);
    const page = layout.pageAt(T);
    const seated = layout.seated(T);

    svg.setAttribute("viewBox", parts.viewBox(T));
    layout.NOTES.forEach((_, i) =>
      redraw(`note-${i}`, layout.noteAt(i, T), (pose) => parts.note(i, pose)),
    );
    const drawSketch = (pose: layout.SheetPose) => parts.sheet(pose, "sketch");
    redraw("sketch-behind", behind ? sketch : null, drawSketch);
    redraw("sketch-over", behind ? null : sketch, drawSketch);
    showIf("film-flat", !filmUp);
    redraw("film-up", filmUp ? film : null, (pose) =>
      parts.sheet(pose, "film"),
    );
    setAttribute("trace", "opacity", layout.traceAt(T).toFixed(2));
    setAttribute("exact", "d", parts.exactArea(rule));
    setAttribute("rough", "d", parts.roughArea(rule));
    setAttribute("rule", "transform", kit.moveBy([0, rule, 0]));
    redraw("pencil-under", over ? null : pencil, parts.pencil);
    redraw("pencil-over", over ? pencil : null, parts.pencil);
    layout.BLOCKS.forEach(({ id }, i) =>
      redraw(id, layout.blockAt(i, T), (pose) => parts.block(i, pose)),
    );
    setAttribute("square", "transform", kit.moveBy([square.x, 0, square.z]));
    redraw("page", page, parts.page);
    showIf("lip-under", !seated);
    showIf("lip-over", seated);
    redraw(
      "guides",
      [layout.guideAt(1, T), layout.linkAt(T), sketch, film, page],
      () => parts.guides(T),
    );
  }

  // ---------- Construction lines ----------

  /**
   * Two lines for each phase, as in a drafted perspective. One is an edge of
   * its part of the drawing, drawn on past the corner. The other runs through
   * its play button, along the drawing's own x direction. They cross, run on a
   * little, and fade out.
   */
  const rows = phases.map((_, i) => {
    const group = document.createElementNS(SVG, "g");
    const gradient = (n: number) =>
      `<linearGradient id="board-line-${i}-${n}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="currentColor"/></linearGradient>` +
      `<path stroke="url(#board-line-${i}-${n})" pathLength="1"/>`;
    group.innerHTML = `${gradient(0)}${gradient(1)}<path class="board-cross"/>`;
    const [edgeFade, edge, buttonFade, button, cross] = group.children;
    return {
      group,
      edge: { fade: edgeFade, path: edge as SVGPathElement },
      button: { fade: buttonFade, path: button as SVGPathElement },
      cross,
    };
  });
  lines.replaceChildren(...rows.map(({ group }) => group));

  /** Where the drawing and the play buttons are on the page. Null when the lines are off. */
  let places: { x: number; y: number; width: number; buttons: Point[] } | null =
    null;
  function measure() {
    const figure = svg.getBoundingClientRect();
    // One screen pixel in the drawing's own units, for the floor's lines.
    const viewWidth = layout.viewAt(T).w * kit.SCALE;
    if (figure.width)
      svg.style.setProperty("--pixel", `${viewWidth / figure.width}px`);

    places = null;
    if (getComputedStyle(lines).display === "none") return;
    const box = area.getBoundingClientRect();
    places = {
      x: figure.left - box.left,
      y: figure.top - box.top,
      width: figure.width,
      buttons: phases.map((phase) => {
        const icon = phase
          .querySelector("[data-play-icon]")!
          .getBoundingClientRect();
        return [icon.left - box.left + 3, icon.top - box.top + icon.height / 2];
      }),
    };
    drawLines();
  }

  /** The edge that is drawn on: its corner, then a point further out. */
  function edgeOf(phase: number): [Point3, Point3] {
    const right = layout.SHEET.x + layout.SHEET.w;
    const corner = layout.BOARD.x + layout.BOARD.w;
    const alongSheet = (pose: layout.SheetPose): [Point3, Point3] => [
      parts.onSheet(pose, right, layout.SHEET.d),
      parts.onSheet(pose, right, layout.SHEET.d + 40),
    ];
    if (phase === 0) return alongSheet(layout.sketchAt(T));
    if (phase === 1) return alongSheet(layout.filmAt(T));
    if (phase === 2)
      return [
        [corner, layout.BOARD.y, 0],
        [corner, layout.BOARD.y, 40],
      ];
    const page = layout.pageAt(T);
    const pageRight = layout.BROWSER.x + layout.BROWSER.w;
    return [
      parts.onSheet(page, pageRight, 0),
      parts.onSheet(page, pageRight, -40),
    ];
  }

  function drawLines() {
    if (!places) return;
    const { x: left, y: top, width, buttons } = places;
    const [viewX, viewY, viewWidth] = parts.viewBox(T).split(" ").map(Number);
    const zoom = width / viewWidth;
    const onPage = (point: Point3): Point => {
      const [x, y] = kit.iso(point);
      return [left + (x - viewX) * zoom, top + (y - viewY) * zoom];
    };
    const [slopeX, slopeY] = kit.iso([100, 0, 0]);
    const slope = slopeY / slopeX;

    buttons.forEach(([bx, by], i) => {
      const { group, edge, button, cross } = rows[i];
      const progress = layout.guideAt(i, T);
      group.style.display = progress < 0.01 ? "none" : "";
      if (progress < 0.01) return;
      // The first half draws the edge, the second half draws the button's line.
      const first = Math.min(1, progress * 2);
      const second = Math.max(0, progress * 2 - 1);
      button.path.style.visibility = second > 0 ? "" : "hidden";

      const [corner, further] = edgeOf(i).map(onPage);
      let meet: Point;
      if (i === 3) {
        // The page's bottom edge runs on past the board, then a plumb line
        // drops to the play button. This keeps clear of the tools.
        const x = bx - 20;
        meet = [x, corner[1] + slope * (x - corner[0])];
        const [, y] = meet;
        drawLine(edge, [corner, [x + 14, y + slope * 14]], meet, first);
        const turn: Point = [x, by - slope * 20];
        drawLine(button, [[bx, by], turn, [x, y - 26]], meet, second);
      } else {
        // Where the two lines meet: x = corner.x + lean (y - corner.y), and
        // y = by + slope (x - bx).
        const lean = (further[0] - corner[0]) / (further[1] - corner[1]);
        const y =
          (by + slope * (corner[0] - lean * corner[1] - bx)) /
          (1 - slope * lean);
        const x = corner[0] + lean * (y - corner[1]);
        meet = [x, y];
        const past = (Math.sign(y - corner[1]) || -1) * (i === 0 ? 16 : 30);
        drawLine(edge, [corner, [x + lean * past, y + past]], meet, first);
        drawLine(
          button,
          [
            [bx, by],
            [x - 64, y - slope * 64],
          ],
          meet,
          second,
        );
      }
      const [x, y] = meet.map((value) => value.toFixed(1)).map(Number);
      cross.setAttribute(
        "d",
        progress > 0.98 ? `M${x - 3} ${y}H${x + 3}M${x} ${y - 3}V${y + 3}` : "",
      );
    });
  }

  /** One line, drawn up to `part` of its length. It is solid until `solid`, then fades out. */
  function drawLine(
    { fade, path }: { fade: Element; path: SVGPathElement },
    points: Point[],
    solid: Point,
    part: number,
  ) {
    const end = points[points.length - 1];
    const ends = { x1: end[0], y1: end[1], x2: solid[0], y2: solid[1] };
    for (const [name, value] of Object.entries(ends))
      fade.setAttribute(name, value.toFixed(1));
    path.setAttribute(
      "d",
      "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L"),
    );
    path.style.strokeDasharray = part < 1 ? `${part.toFixed(3)} 2` : "none";
  }

  // ---------- Pointing at a phase ----------

  /** The phase the visitor points at or has focused, from 0. */
  let pointed: number | null = null;
  function highlight() {
    // A phase that hasn't been drawn yet has nothing to show.
    const shown =
      pointed !== null && T >= layout.PHASE_ENDS[pointed] - 0.05
        ? pointed
        : null;
    for (const layer of layers)
      layer.toggleAttribute(
        "data-away",
        shown !== null && Number(layer.dataset.phase) !== shown + 1,
      );
    rows.forEach(({ group }, i) =>
      group.toggleAttribute("data-on", i === shown),
    );
    phases.forEach((phase, i) =>
      phase.toggleAttribute("data-pointed", i === pointed),
    );
  }
  function point(phase: number | null) {
    if (phase === pointed) return;
    pointed = phase;
    highlight();
  }
  /** The phase an element belongs to: in the list, or in the drawing. */
  function phaseOf(target: EventTarget | null) {
    if (!(target instanceof Element)) return null;
    const inList = phases.findIndex((phase) => phase.contains(target));
    if (inList >= 0) return inList;
    const layer = target.closest<SVGElement>("[data-phase]");
    return layer ? Number(layer.dataset.phase) - 1 : null;
  }
  area.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType === "mouse") point(phaseOf(event.target));
    },
    { signal },
  );
  area.addEventListener("pointerleave", () => point(null), { signal });
  area.addEventListener(
    "focusin",
    ({ target }) => {
      if (target instanceof Element && target.matches(":focus-visible"))
        point(phaseOf(target));
    },
    { signal },
  );
  area.addEventListener("focusout", () => point(null), { signal });

  // ---------- Playing ----------

  let wasPlaying = false;
  function paint({ T: time, mode, playing, phase, part, started }: Playback) {
    T = time;
    // A press hides the highlight. When playing stops, the phase that still
    // has keyboard focus gets it back.
    const focused = document.activeElement;
    if (wasPlaying && !playing && focused?.matches(":focus-visible"))
      pointed ??= phaseOf(focused);
    wasPlaying = playing;
    drawBoard();
    drawLines();
    highlight();
    onMode(mode);
    phases.forEach((element, i) => {
      const current = i === phase;
      const done = current && !playing && part >= 1;
      element.toggleAttribute("data-current", current);
      element.toggleAttribute("data-playing", current && playing);
      element.toggleAttribute("data-done", done);
      element.style.setProperty(
        "--part",
        current && (playing || done) ? part.toFixed(3) : "0",
      );
      const button = element.querySelector("button")!;
      // Under reduced motion the drawing starts out finished, but no phase
      // has played, so none is the current one.
      if ((current && playing) || (done && started))
        button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  /** The drawing's place at the last frame of a scroll to it. Null when there's no scroll. */
  let scrollingFrom: number | null = null;
  let stillFrames = 0;
  /**
   * On phones the phases are under the drawing, so a press can find it cut off
   * or off screen. Only a tap or click scrolls to it. A key press doesn't, so
   * the focused button stays in view.
   */
  function scrollToDrawing(press: Press) {
    scrollingFrom = null;
    // The browser counts taps and clicks here. For a key press it's 0.
    if (press.detail === 0) return;
    const { top, bottom } = svg.getBoundingClientRect();
    // The page's scroll padding: the bottom bar can cover the lower part.
    const page = getComputedStyle(document.documentElement);
    const start = parseFloat(page.scrollPaddingTop);
    const end = innerHeight - parseFloat(page.scrollPaddingBottom);
    // Already all in view, give or take a pixel of rounding.
    if (top > start - 1 && bottom < end + 1) return;
    scrollingFrom = top;
    stillFrames = 0;
    // The box around the drawing: Safari scrolls to the wrong place for an SVG.
    svg.parentElement!.scrollIntoView({
      block: "nearest",
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
  }
  /** False until that scroll has stopped, so the visitor sees the whole phase. */
  function scrollIsOver() {
    if (scrollingFrom === null) return true;
    const { top } = svg.getBoundingClientRect();
    stillFrames = top === scrollingFrom ? stillFrames + 1 : 0;
    scrollingFrom = stillFrames < 5 ? top : null;
    return scrollingFrom === null;
  }

  const player = createPlayer({
    figure: svg,
    phaseEnds: layout.PHASE_ENDS,
    ready: scrollIsOver,
    paint,
  });

  function playPhase(phase: number, press: Press) {
    point(null);
    // A short fade softens the jump back to the phase's start.
    if (!reducedMotion.matches)
      svg.animate([{ opacity: 0.25 }, { opacity: 1 }], {
        duration: 260,
        easing: "ease-out",
      });
    player.playPhase(phase);
    scrollToDrawing(press);
  }
  /** The main button. Pausing doesn't scroll. */
  function toggle(press: Press) {
    if (player.toggle() === "playing") scrollToDrawing(press);
  }
  svg.addEventListener(
    "click",
    (press) => {
      const phase = phaseOf(press.target);
      if (phase !== null) playPhase(phase, press);
    },
    { signal },
  );

  const resize = new ResizeObserver(measure);
  resize.observe(area);
  void document.fonts.ready.then(() => {
    if (!signal.aborted) measure();
  });

  return {
    playPhase,
    toggle,
    destroy() {
      cleanup.abort();
      resize.disconnect();
      player.destroy();
      svg.replaceChildren();
      lines.replaceChildren();
    },
  };
}
