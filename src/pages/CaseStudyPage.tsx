import { useState } from "react";
import { Link } from "react-router";
import { EmailContact } from "../components/EmailContact";
import { ScreenRow } from "../components/ScreenRow";
import { ScreenViewer } from "../components/ScreenViewer";
import type {
  CaseStudy,
  CaseStudyBlock,
  CaseStudyPart,
  CaseStudyScreen,
} from "../content/caseStudies";
import type { Project } from "../content/projects";
import { caseStudyPage } from "../content/site";
import { formatYears } from "../formatYears";
import { useDocumentTitle } from "../useDocumentTitle";

/**
 * One finished project in depth. It opens with the way back to the Projects
 * section, then the full title and a meta row, then the eight parts, and ends
 * with an invitation to email.
 *
 * From 640px each part's heading sits in the left column and its text in the
 * right, on a 2fr / 3fr split. A row of screens starts at the left column's
 * edge, under the words it proves. Below 640px everything stacks.
 */
export function CaseStudyPage({
  project,
}: {
  project: Project & { caseStudy: CaseStudy };
}) {
  const { caseStudy } = project;
  useDocumentTitle(caseStudyPage.title(project.shortTitle));

  // The viewer goes through every screen on the page, in page order.
  const screens = caseStudy.flatMap(({ body }) =>
    body.flatMap((block) => (isScreens(block) ? block.screens : [])),
  );
  const [viewing, setViewing] = useState<{
    index: number;
    opener: HTMLElement;
  } | null>(null);
  function open(screen: CaseStudyScreen, opener: HTMLElement) {
    setViewing({ index: screens.indexOf(screen), opener });
  }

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
            {groupBlocks(part.body).map((group, groupIndex) =>
              "screens" in group ? (
                <div key={groupIndex} className="mt-2 min-w-0 sm:col-span-2">
                  <ScreenRow
                    name={group.rowName}
                    screens={group.screens}
                    onOpen={open}
                  />
                </div>
              ) : (
                <div
                  key={groupIndex}
                  className={`flex flex-col gap-4 sm:col-start-2 sm:px-6 ${
                    groupIndex === 0 ? "mt-3 sm:mt-0" : ""
                  } ${
                    // The summary is the page's lead line, at role size.
                    index === 0 ? "text-role" : ""
                  }`}
                >
                  {group.texts.map((block, blockIndex) => (
                    <TextBlock key={blockIndex} block={block} />
                  ))}
                </div>
              ),
            )}
          </section>
        ))}
      </div>

      {viewing && (
        <ScreenViewer
          screens={screens}
          index={viewing.index}
          opener={viewing.opener}
          onMove={(index) => setViewing({ ...viewing, index })}
          onClose={() => setViewing(null)}
        />
      )}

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

type RowOfScreens = Extract<CaseStudyBlock, { screens: unknown }>;
type Text = Exclude<CaseStudyBlock, RowOfScreens>;

function isScreens(block: CaseStudyBlock): block is RowOfScreens {
  return typeof block === "object" && "screens" in block;
}

/** A part's blocks in order, with the texts between two rows of screens together. */
function groupBlocks(body: CaseStudyPart["body"]) {
  const groups: (RowOfScreens | { texts: Text[] })[] = [];
  for (const block of body) {
    const last = groups.at(-1);
    if (isScreens(block)) groups.push(block);
    else if (last && "texts" in last) last.texts.push(block);
    else groups.push({ texts: [block] });
  }
  return groups;
}

function TextBlock({ block }: { block: Text }) {
  if (typeof block === "string") {
    return <p className="max-w-[65ch]">{block}</p>;
  }
  if ("note" in block) {
    return <p className="max-w-[65ch] text-small text-muted">{block.note}</p>;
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
        // Each tool stays whole on a line ("Gemini API").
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
