import { resumeLink, site } from "../content/site";

/**
 * A link to the resume PDF, the same everywhere: it opens in a new tab, and
 * its name says so to screen readers. `label` changes the visible words,
 * `className` the look.
 */
export function ResumeLink({
  label = resumeLink.label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={site.resumeFile}
      target="_blank"
      rel="noopener"
      // Sets the name screen readers use. From the hidden text alone, browsers
      // add a space: "Resume (PDF) , opens in a new tab".
      aria-label={`${label}${resumeLink.newTabNote}`}
      className={className}
    >
      {/* One <span> round all of it, for stand-alone-link's block. */}
      <span>
        {label}
        <span className="sr-only">{resumeLink.newTabNote}</span>
      </span>
    </a>
  );
}
