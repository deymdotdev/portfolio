import { site } from "../content/site";

/** Availability, roles, place and time zone. Never hidden: if it stops being true, its words change. */
export function StatusLine({ className = "" }: { className?: string }) {
  return (
    <p className={`font-heading text-small text-muted ${className}`}>
      {site.statusLine}
    </p>
  );
}
