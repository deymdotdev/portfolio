import { site } from "../content/site";

/**
 * Availability, roles, place and time zone. Never hidden: if it stops being
 * true, its words change.
 *
 * Each part is an inline block that carries its trailing "·", so the line
 * breaks only after a dot and the dot ends the line. A part breaks inside
 * itself only when it is wider than the column on its own.
 */
export function StatusLine({ className = "" }: { className?: string }) {
  const parts = site.statusLine.flat();
  return (
    <p className={`font-heading text-small text-muted ${className}`}>
      {parts.map((part, index) => (
        <span key={part}>
          <span className="inline-block">
            {part}
            {index < parts.length - 1 && "\u00A0·"}
          </span>
          {index < parts.length - 1 && " "}
        </span>
      ))}
    </p>
  );
}
