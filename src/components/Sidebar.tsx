import { Link } from "react-router";
import { frame, sections, site, type SectionId } from "../content/site";
import { EmailContact } from "./EmailContact";
import { ResumeLink } from "./ResumeLink";
import { StatusLine } from "./StatusLine";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * The frame from 1024px, in six groups. It stays in view while the page
 * scrolls. In a short window the space between the groups shrinks first; only
 * then does the sidebar scroll on its own. The name has no underline at rest:
 * the accent underline shows on hover and press. The other links have none at
 * rest either, and get the accent block. Name and role sit level with the
 * page's first heading, and the last four groups at the foot, like the title
 * block of a drawing.
 *
 * It clips what sticks out, so it is wider than its text: on the left 1.5rem,
 * for the margin line and its tick, and on the right 1rem, for the focus
 * frame, which reaches 13px out.
 */
export function Sidebar({ current }: { current: SectionId | null }) {
  const linkClassName = "stand-alone-link no-underline";
  return (
    <header className="sidebar-space sticky top-0 col-span-3 -mr-4 -ml-6 hidden h-dvh flex-col self-start overflow-y-auto pr-4 pl-6 lg:flex">
      <div>
        <p className="font-heading text-small-heading font-semibold">
          <Link
            to="/"
            translate="no"
            className="inline-block no-underline hover:underline active:underline"
          >
            {site.name}
          </Link>
        </p>
        <p className="mt-1 font-heading text-small text-muted">{site.role}</p>
      </div>

      {/* role="list", here and below: Safari stops announcing a list once its
          markers are removed, and Tailwind removes them. */}
      <nav aria-label={frame.sectionsLabel} className="margin-line">
        <ul role="list" className="font-heading text-small">
          {sections.map(({ id, label }) => (
            <li key={id}>
              <Link
                to={{ pathname: "/", hash: id }}
                aria-current={current === id ? "true" : undefined}
                className={linkClassName}
              >
                <span>{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <StatusLine className="mt-auto" />
      <div className="flex flex-col gap-2 font-heading text-small">
        <EmailContact variant="sidebar" />
        <p>
          <ResumeLink className={linkClassName} />
        </p>
      </div>
      <ul
        role="list"
        aria-label={frame.contactLabel}
        className="flex flex-wrap gap-x-6 gap-y-2 font-heading text-small"
      >
        <li>
          <a href={site.links.github} translate="no" className={linkClassName}>
            <span>{frame.githubLabel}</span>
          </a>
        </li>
        <li>
          <a
            href={site.links.linkedin}
            translate="no"
            className={linkClassName}
          >
            <span>{frame.linkedinLabel}</span>
          </a>
        </li>
      </ul>
      <ThemeSwitch />
    </header>
  );
}
