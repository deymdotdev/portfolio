import type { Project } from "../content/projects";
import { projectsSection } from "../content/site";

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
  const { slug, shortTitle, summary, tools } = project;
  const headingId = `project-${slug}`;

  return (
    <article
      aria-labelledby={headingId}
      className="overflow-hidden rounded-[2px] bg-card sm:grid sm:grid-cols-[2fr_3fr]"
    >
      <div className="flex aspect-[16/10] items-end bg-card p-4 sm:aspect-auto sm:min-h-48">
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
            {tools.join(", ")}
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

function formatYears({ start, end }: { start: number; end?: number }) {
  if (end === undefined) return projectsSection.ongoing(start);
  if (end === start) return String(start);
  return `${start}–${end}`;
}
