import { Link } from "react-router";
import { frame, site } from "../content/site";
import { EmailContact } from "./EmailContact";
import { ResumeLink } from "./ResumeLink";
import { SectionLinks } from "./SectionLinks";
import { StatusLine } from "./StatusLine";

/**
 * The frame from 1024px. It stays in view while the page scrolls and scrolls
 * on its own if it is taller than the screen. The name has no underline at
 * rest, like the top bar's: the accent underline shows on hover and press,
 * and it keeps the focus ring. Name and role sit level with the
 * page's first heading; the contact block sits at the foot, like the title
 * block of a drawing. It clips what sticks out, so it starts 0.5rem further
 * left than its text: room for the links' focus ring.
 */
export function Sidebar() {
  return (
    <header className="sticky top-0 col-span-3 -ml-2 hidden h-dvh flex-col self-start overflow-y-auto pt-24 pb-12 pl-2 lg:flex">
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

      <SectionLinks className="mt-12 text-small" />

      <div className="mt-auto flex flex-col gap-6 pt-12">
        <StatusLine />
        <EmailContact variant="sidebar" />
        <ul
          aria-label={frame.contactLabel}
          className="flex flex-wrap gap-x-6 gap-y-2 font-heading text-small"
        >
          <li>
            <ResumeLink />
          </li>
          <li>
            <a href={site.links.github} translate="no">
              {frame.githubLabel}
            </a>
          </li>
          <li>
            <a href={site.links.linkedin} translate="no">
              {frame.linkedinLabel}
            </a>
          </li>
        </ul>
      </div>
    </header>
  );
}
