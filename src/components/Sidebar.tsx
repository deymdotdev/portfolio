import { Link } from "react-router";
import { frame, site } from "../content/site";
import { EmailContact } from "./EmailContact";
import { ResumeLink } from "./ResumeLink";
import { SectionLinks } from "./SectionLinks";
import { StatusLine } from "./StatusLine";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * The frame from 1024px. It stays in view while the page scrolls and scrolls
 * on its own if it is taller than the screen. The name has no underline at
 * rest, like the top bar's: the accent underline shows on hover and press.
 * The other links have none at rest either, and get the accent block. Name
 * and role sit level with the page's first heading; the contact block sits at the foot, like the title
 * block of a drawing. It clips what sticks out, so it is 1rem wider than its
 * text on both sides: room for the focus frame, which reaches 13px out.
 */
export function Sidebar() {
  const linkClassName = "stand-alone-link no-underline";
  return (
    <header className="sticky top-0 col-span-3 -mx-4 hidden h-dvh flex-col self-start overflow-y-auto pt-24 px-4 pb-12 lg:flex">
      <p className="font-heading text-small-heading font-semibold">
        <Link
          to="/"
          translate="no"
          className="no-underline hover:underline active:underline"
        >
          {site.name}
        </Link>
      </p>
      <p className="mt-1 font-heading text-small text-muted">{site.role}</p>

      <SectionLinks
        className="mt-12 text-small"
        linkClassName={linkClassName}
      />

      <div className="mt-auto flex flex-col gap-6 pt-12">
        <StatusLine />
        <EmailContact variant="sidebar" />
        <ul
          aria-label={frame.contactLabel}
          className="flex flex-wrap gap-x-6 gap-y-2 font-heading text-small"
        >
          <li>
            <ResumeLink className={linkClassName} />
          </li>
          <li>
            <a
              href={site.links.github}
              translate="no"
              className={linkClassName}
            >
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
      </div>
    </header>
  );
}
