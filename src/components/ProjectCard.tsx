import { Link } from "react-router";
import { caseStudyPath, type Project } from "../content/projects";
import { caseStudyPage, projectsSection } from "../content/site";
import { formatYears } from "../formatYears";

/**
 * One project: the image area (a placeholder until real screens exist) and
 * its text. Sideways from 640px (2fr image / 3fr text); below that it
 * stacks with the image area on top.
 *
 * Only the fields the project has are shown. The facts at the foot (status,
 * years, role) become a row of hairline cells when there are two or more of
 * them; status alone is a plain line, so a hairline never holds nothing.
 */
export function ProjectCard({ project }: { project: Project }) {
  const { slug, shortTitle, summary, tools, caseStudy } = project;
  const headingId = `project-${slug}`;

  return (
    <article
      aria-labelledby={headingId}
      className="rounded-[2px] bg-card sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      {/* No overflow-hidden on the card, so a focus ring near its edge is
          never cut off: the image area rounds its own outer corners instead. */}
      <div className="flex aspect-[16/10] items-end rounded-t-[2px] bg-card p-4 sm:aspect-auto sm:min-h-48 sm:rounded-tr-none sm:rounded-l-[2px]">
        <p className="font-heading text-tiny text-muted">
          {projectsSection.placeholder}
        </p>
      </div>

      <div className="flex flex-col p-6">
        <h3 id={headingId}>{shortTitle}</h3>
        <p className="mt-2">{summary}</p>
        {tools && tools.length > 0 && (
          <p className="mt-4 font-heading text-small text-muted">
            <span className="sr-only">{`${projectsSection.toolsLabel}: `}</span>
            {/* Tool names are brand names: not for auto-translation, and
                each one stays whole on a line ("Gemini API"). */}
            <span translate="no">
              {tools.map((tool, index) => (
                <span key={tool}>
                  {index > 0 && ", "}
                  <span className="whitespace-nowrap">{tool}</span>
                </span>
              ))}
            </span>
          </p>
        )}
        {caseStudy && (
          <p className="mt-4 font-heading text-small">
            {/* The title is in the link's name, so it makes sense on its own,
                as in a screen reader's list of links. The name starts with
                the visible words. (Hidden text inside the link would add a
                stray space before the colon.) */}
            <Link
              to={caseStudyPath(slug)}
              aria-label={`${caseStudyPage.cardLinkLabel}: ${shortTitle}`}
            >
              {caseStudyPage.cardLinkLabel}
            </Link>
          </p>
        )}
        {/* Pinned to the foot of the text, like the title block of a drawing. */}
        <div className="mt-auto pt-8">
          <ProjectFacts project={project} />
        </div>
      </div>
    </article>
  );
}

function ProjectFacts({ project }: { project: Project }) {
  const { status, years, role } = project;
  const facts = [
    { label: projectsSection.statusLabel, value: status, className: "" },
    years && {
      label: projectsSection.yearsLabel,
      value: formatYears(years),
      className: "font-mono text-data",
    },
    role && { label: projectsSection.roleLabel, value: role, className: "" },
  ].filter((fact) => !!fact);

  const isRow = facts.length > 1;
  return (
    <dl
      className={
        isRow
          ? "grid divide-y divide-hairline border-t border-hairline font-heading text-small sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-y-0"
          : "font-heading text-small"
      }
    >
      {facts.map(({ label, value, className }) => (
        <div
          key={label}
          className={isRow ? "py-2 sm:px-4 sm:pt-3 sm:pb-0 sm:first:pl-0" : ""}
        >
          <dt className="sr-only">{label}</dt>
          <dd className={className}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
