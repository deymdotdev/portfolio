import type { ComponentProps } from "react";

const icons = {
  back: "M14 8H2.5M7 3.5 2.5 8 7 12.5",
  on: "M2 8H13.5M9 3.5 13.5 8 9 12.5",
  close: "M3 3 13 13M13 3 3 13",
};

/** A small square button with an icon and no visible words. `label` is its only name. */
export function SquareButton({
  label,
  icon,
  ...rest
}: {
  label: string;
  icon: keyof typeof icons;
} & Omit<
  ComponentProps<"button">,
  "aria-label" | "children" | "className" | "type"
>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="square-button"
      {...rest}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        aria-hidden="true"
      >
        <path d={icons[icon]} />
      </svg>
    </button>
  );
}
