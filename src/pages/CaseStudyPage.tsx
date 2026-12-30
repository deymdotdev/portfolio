import { Link } from "react-router";
import { EmailContact } from "../components/EmailContact";
import type { CaseStudy, CaseStudyBlock } from "../content/caseStudies";
import type { Project } from "../content/projects";
import { caseStudyPage } from "../content/site";
import { formatYears } from "../formatYears";
import { useDocumentTitle } from "../useDocumentTitle";

/**
 * One finished project in depth, text only for now. It opens with the way
 * back to the Projects section, then the full title and a meta row, then the
 * eight parts, and ends with an invitation to email.
 *
 * From 640px each part's heading sits in the left column and its text in the
 * right, on the project card's 2fr / 3fr split, its text where the card's text
 * starts, as the Up next list does. The page keeps the grid of the card it
 * came from. Below 640px they stack.
 */
export function CaseStudyPage({
  project,
}: {
  project: Project & { caseStudy: CaseStudy };
}) {
  const { caseStudy } = project;
  useDocumentTitle(caseStudyPage.title(project.shortTitle));

  return (
    <article aria-labelledby="case-study-title" className="pt-10">
      <p className="font-heading text-small">
        <Link
          to={{ pathname: "/", hash: "projects" }}
          className="stand-alone-link"
        >
          <span>
            <BackArrow />
            {caseStudyPage.backLinkLabel}
          </span>
        </Link>
      </p>

      <h1 id="case-study-title" className="mt-8">
        {project.fullTitle ?? project.shortTitle}
      </h1>
      <MetaRow project={project} />

      <div className="mt-16 flex flex-col gap-12 sm:mt-20 sm:gap-16">
        {caseStudy.map((part, index) => (
          // A plain <section> with no name: eight named regions would crowd
          // the landmark list. The headings carry the structure.
          <section
            key={part.heading}
            className="sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            <h2>{part.heading}</h2>
            <div
              className={`mt-3 flex flex-col gap-4 sm:mt-0 sm:px-6 ${
                // The summary is the page's lead line, at role size.
                index === 0 ? "text-role" : ""
              }`}
            >
              {part.body.map((block, blockIndex) => (
                <Block key={blockIndex} block={block} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* The ending sits on the text column, set apart by space alone. */}
      <div className="mt-20 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="sm:col-start-2 sm:px-6">
          <p className="max-w-[65ch] text-role">{caseStudyPage.ending}</p>
          <div className="mt-4">
            <EmailContact variant="plain" />
          </div>
        </div>
      </div>
    </article>
  );
}

function Block({ block }: { block: CaseStudyBlock }) {
  if (typeof block === "string") {
    return <p className="max-w-[65ch]">{block}</p>;
  }
  return (
    // role="list": Safari stops announcing a list once its markers are
    // removed, and Tailwind removes them.
    <ul role="list" className="case-study-list max-w-[65ch]">
      {block.list.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * Year, role, status and tools: a row of hairline cells, because it holds
 * data. Each value has a visible label above it. Missing facts are left out.
 */
function MetaRow({ project }: { project: Project }) {
  const { years, role, status, tools } = project;
  const facts = [
    years && {
      label: caseStudyPage.yearsLabel,
      value: formatYears(years),
      className: "font-mono text-data",
    },
    role && { label: caseStudyPage.roleLabel, value: role },
    { label: caseStudyPage.statusLabel, value: status },
    tools &&
      tools.length > 0 && {
        label: caseStudyPage.toolsLabel,
        // Each tool stays whole on a line ("Gemini API"), as on the card.
        value: tools.map((tool, index) => (
          <span key={tool}>
            {index > 0 && ", "}
            <span className="whitespace-nowrap">{tool}</span>
          </span>
        )),
        // Tool names are brand names: not for auto-translation.
        translate: "no" as const,
      },
  ].filter((fact) => !!fact);

  return (
    <dl className="mt-8 grid grid-cols-2 gap-y-4 border-t border-hairline pt-3 font-heading text-small sm:grid-cols-[auto_auto_auto_minmax(0,1fr)] sm:divide-x sm:divide-hairline">
      {facts.map(({ label, value, className = "", translate }) => (
        <div key={label} className="pr-4 sm:px-4 sm:first:pl-0">
          <dt className="text-tiny text-muted">{label}</dt>
          <dd className={`mt-1 ${className}`} translate={translate}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** "←", drawn: the site's fonts are a Latin subset without the arrow. */
function BackArrow() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden="true"
      className="mr-2 inline align-[-0.15em]"
    >
      <path d="M13 7H1.5M6 2.5 1.5 7 6 11.5" />
    </svg>
  );
}
