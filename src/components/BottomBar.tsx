import { Link } from "react-router";
import { frame, sections } from "../content/site";
import { dotPath } from "../dotPath";
import type { BarItem } from "../useCurrentPlace";
import { useHiddenByScroll } from "../useHiddenByScroll";

/**
 * The frame below 1024px: six icons that float at the bottom of the window, to
 * the top of the home page, its sections and the footer. It hides while the
 * visitor scrolls down. The icons have no visible words, so each link's
 * aria-label is its only name.
 */
export function BottomBar({ current }: { current: BarItem | null }) {
  const isHidden = useHiddenByScroll();
  return (
    <nav
      aria-label={frame.sectionsLabel}
      data-hidden={isHidden || undefined}
      className="bottom-bar lg:hidden print:hidden"
    >
      {/* role="list": Safari stops announcing a list once its markers are
          removed, and Tailwind removes them. */}
      <ul role="list">
        {items.map(({ id, label, to }) => (
          <li key={id}>
            <Link
              to={to}
              aria-label={label}
              aria-current={current === id ? "true" : undefined}
            >
              <svg viewBox="0 0 22 22" className="size-[22px]" aria-hidden>
                <path d={icons[id]} fill="currentColor" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const items: {
  id: BarItem;
  label: string;
  to: { pathname?: string; hash?: string };
}[] = [
  { id: "home", label: frame.homeLabel, to: { pathname: "/" } },
  ...sections.map(({ id, label }) => ({
    id,
    label,
    to: { pathname: "/", hash: id },
  })),
  // The footer of the page the visitor is on.
  { id: "contact", label: frame.footerHeading, to: { hash: "contact" } },
];

/** One character for each place on a 13 × 13 grid of dots; # is a dot. */
const icons: Record<BarItem, string> = {
  // A house.
  home: dots(`
    ......#......
    .....###.....
    ....#####....
    ...#######...
    ..#########..
    .###########.
    #############
    ..#########..
    ..###...###..
    ..###...###..
    ..###...###..
    ..###...###..
    .............`),
  // A grid of four tiles. Not two sheets: the copy button has those.
  projects: dots(`
    #####...#####
    #####...#####
    #####...#####
    #####...#####
    #####...#####
    .............
    .............
    .............
    #####...#####
    #####...#####
    #####...#####
    #####...#####
    #####...#####`),
  // A drafting triangle.
  "how-i-work": dots(`
    .#...........
    .##..........
    .###.........
    .####........
    .#####.......
    .##.###......
    .##..###.....
    .##...###....
    .##....###...
    .##.....###..
    .###########.
    .############
    .............`),
  // A briefcase.
  experience: dots(`
    .............
    ...#######...
    ...##...##...
    #############
    #############
    #############
    #############
    .....###.....
    #############
    #############
    #############
    #############
    .............`),
  // A head and shoulders.
  about: dots(`
    ....#####....
    ...#######...
    ...#######...
    ...#######...
    ...#######...
    ....#####....
    .............
    ...#######...
    .###########.
    #############
    #############
    #############
    .............`),
  // An envelope.
  contact: dots(`
    .............
    .###########.
    ..#########..
    #..#######..#
    ##..#####..##
    ###..###..###
    ####..#..####
    #####...#####
    #############
    #############
    #############
    #############
    .............`),
};

/**
 * An icon as one SVG path. The dots are 1.5px apart. At the shape's edge they
 * just touch, so its outline is clear at this small size, and further in they
 * overlap: the size follows how far, in steps, the nearest empty place is.
 */
function dots(drawing: string) {
  const rows = drawing.trim().split(/\s+/);
  const isDot = (x: number, y: number) => rows[y]?.[x] === "#";
  /** 1 at the shape's edge, 3 and more deep inside it. */
  const depth = (x: number, y: number) => {
    const steps = [-2, -1, 0, 1, 2];
    const empty = steps.flatMap((down) =>
      steps
        .filter((across) => !isDot(x + across, y + down))
        .map((across) => Math.hypot(across, down)),
    );
    return Math.min(3, ...empty);
  };
  return rows
    .flatMap((row, y) =>
      [...row].map((_, x) =>
        isDot(x, y)
          ? dotPath(2 + x * 1.5, 2 + y * 1.5, 0.7 + 0.05 * depth(x, y))
          : "",
      ),
    )
    .join("");
}
