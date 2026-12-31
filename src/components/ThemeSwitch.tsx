import { useId, useState, type KeyboardEvent } from "react";
import { frame } from "../content/site";
import { chooseTheme, useThemeChoice, type ThemeChoice } from "../theme";

/**
 * Light, System or Dark, as three radio buttons that look like icons on a
 * line. It sits in the sidebar and, below 1024px, in the footer: the CSS sets
 * the size for each.
 */
export function ThemeSwitch() {
  const choice = useThemeChoice();
  const name = useId(); // each switch on the page is a group of its own
  // The browsers' own :focus-visible isn't enough here. Safari stops matching it
  // once an arrow key moves the choice, and Chrome starts matching it when any
  // key, such as Shift, follows a click. So the switch notes what was used last,
  // and the CSS shows the focus frame for the keys that move focus.
  const [lastUsed, setLastUsed] = useState<"keys" | "pointer">();
  function noteKey({ key }: KeyboardEvent) {
    if (key === "Tab" || key.startsWith("Arrow")) setLastUsed("keys");
  }
  if (!choice) return null;
  return (
    <fieldset
      className="theme-switch"
      data-last-used={lastUsed}
      onKeyDown={noteKey}
      // Tab is pressed before focus arrives, and let go after.
      onKeyUp={noteKey}
      onPointerDown={() => setLastUsed("pointer")}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) setLastUsed(undefined);
      }}
    >
      <legend className="sr-only">{frame.themeLabel}</legend>
      {stops.map(({ value, icon }) => (
        <label key={value}>
          <svg viewBox="-9 -9 18 18" className="size-4.5" aria-hidden="true">
            <path d={icon} fill="currentColor" />
          </svg>
          <span className="sr-only">{frame.themeChoices[value]}</span>
          <input
            type="radio"
            name={name}
            checked={choice === value}
            onChange={() => chooseTheme(value)}
          />
        </label>
      ))}
    </fieldset>
  );
}

const stops: { value: ThemeChoice; icon: string }[] = [
  // The sun: a disc whose dots shrink towards its edge, like a printed photo.
  { value: "light", icon: dots((x, y) => 0.39 * (4.5 - Math.hypot(x, y))) },
  // A screen's outline, and its stand.
  {
    value: "system",
    icon: dots((x, y) => {
      const onSides = Math.abs(x) === 4 && y >= -3 && y <= 2;
      const onEdges = (y === -3 || y === 2) && Math.abs(x) <= 4;
      const onStand = y === 4 && Math.abs(x) <= 1;
      return onSides || onEdges || onStand ? 0.75 : 0;
    }),
  },
  // The moon: a disc with a round bite out of its top right.
  {
    value: "dark",
    icon: dots((x, y) =>
      Math.hypot(x, y) < 4.1 ? 0.6 * (Math.hypot(x - 1.9, y + 1.8) - 2.7) : 0,
    ),
  },
];

/**
 * An icon drawn with dots, as one SVG path. `radius` gives the dot at each
 * place on a 9 × 9 grid, counted in steps of 1.875px from the middle.
 */
function dots(radius: (x: number, y: number) => number) {
  const steps = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  return steps
    .flatMap((y) =>
      steps.map((x) => {
        const r = Math.min(radius(x, y), 0.88);
        if (r < 0.25) return "";
        const [size, across] = [r.toFixed(2), (2 * r).toFixed(2)];
        const [left, middle] = [(x * 1.875 - r).toFixed(2), y * 1.875];
        return `M${left} ${middle}a${size} ${size} 0 1 0 ${across} 0a${size} ${size} 0 1 0 -${across} 0`;
      }),
    )
    .join("");
}
