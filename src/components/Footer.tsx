import { frame, site } from "../content/site";
import { EmailContact } from "./EmailContact";
import { ResumeLink } from "./ResumeLink";
import { StatusLine } from "./StatusLine";
import { ThemeSwitch } from "./ThemeSwitch";

/** The end of every page, at #contact: contact and availability, one step away. */
export function Footer() {
  return (
    <footer
      id="contact"
      tabIndex={-1}
      aria-labelledby="contact-heading"
      className="mt-24 border-t border-hairline pt-12 pb-16"
    >
      <h2 id="contact-heading">{frame.footerHeading}</h2>
      <div className="mt-6">
        <EmailContact variant="footer" />
      </div>
      {/* role="list": Safari stops announcing a list once its markers are
          removed, and Tailwind removes them. */}
      <ul
        role="list"
        className="mt-8 flex flex-wrap gap-x-6 gap-y-3 font-heading text-small"
      >
        <li>
          <a
            href={site.links.linkedin}
            translate="no"
            className="stand-alone-link"
          >
            <span>{frame.linkedinLabel}</span>
          </a>
        </li>
        <li>
          <a
            href={site.links.github}
            translate="no"
            className="stand-alone-link"
          >
            <span>{frame.githubLabel}</span>
          </a>
        </li>
        <li>
          <ResumeLink className="stand-alone-link" />
        </li>
        <li>
          <a href={site.links.repo} className="stand-alone-link">
            <span>{frame.repoLinkLabel}</span>
          </a>
        </li>
      </ul>
      <StatusLine className="mt-8" />
      {/* From 1024px it is in the sidebar. */}
      <div className="mt-8 lg:hidden">
        <ThemeSwitch />
      </div>
    </footer>
  );
}
