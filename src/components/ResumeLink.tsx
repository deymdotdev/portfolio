import { resumeLink, site } from "../content/site";

/**
 * A link to the resume PDF, the same everywhere: it opens in a new tab, and
 * hidden text after the label says so to screen readers. `label` changes the
 * visible words, `className` the look.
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
      // Browsers put a space before the hidden text, which would make the name
      // "Resume (PDF) , opens in a new tab". This sets it without the space.
      aria-label={`${label}${resumeLink.newTabNote}`}
      className={className}
    >
      {label}
      <span className="sr-only">{resumeLink.newTabNote}</span>
    </a>
  );
}
