import { useRef, useState } from "react";
import { Link } from "react-router";
import { EmailContact } from "../components/EmailContact";
import { ScreenRow } from "../components/ScreenRow";
import { ScreenViewer } from "../components/ScreenViewer";
import { VideoPlayer } from "../components/VideoPlayer";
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
import { useWindowEdge } from "../useWindowEdge";

/**
 * One finished project in depth. It opens with the way back to the Projects
 * section, then the title and the facts, then the eight parts, and ends
 * with an invitation to email.
 *
 * From 640px each part's heading sits in the left column and its text in the
 * right, on a 2fr / 3fr split. The heading stays in view beside its text. A row
 * of screens and the video start at the left column's edge, under the words.
 * Below 640px everything stacks, and the headings scroll away.
 */
export function CaseStudyPage({
  project,
}: {
  project: Project & { caseStudy: CaseStudy };
}) {
  const { caseStudy } = project;
  useDocumentTitle(caseStudyPage.title(project.shortTitle));
  const head = useRef<HTMLDivElement>(null);
  useWindowEdge(head);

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

      {/* The measured column. The head itself runs past it from 1360px. */}
      <div ref={head} className="mt-8">
        <div className="case-study-head">
          <hgroup>
            {/* A little smaller below 336px, so that it fits in two lines. */}
            <h1 id="case-study-title" className="max-[21rem]:text-[1.625rem]">
              {project.shortTitle}
            </h1>
            {project.fullTitle && (
              <p className="mt-4 font-heading text-small text-balance text-muted">
                <FullTitle
                  fullTitle={project.fullTitle}
                  client={project.client}
                />
              </p>
            )}
          </hgroup>
          <Facts project={project} />
        </div>
      </div>

      <div className="mt-16 flex flex-col gap-12 sm:mt-20 sm:gap-16">
        {caseStudy.map((part, index) => (
          // A plain <section> with no name: eight named regions would crowd
          // the landmark list. The headings carry the structure.
          <section
            key={part.heading}
            className="sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            {/* This box is as tall as the first text beside it, and the title
                stays in view only inside it: it never reaches the pictures. */}
            <div>
              <h2 className="sm:sticky sm:top-10">{part.heading}</h2>
            </div>
            {groupBlocks(part.body).map((group, groupIndex) =>
              "video" in group ? (
                // From 640px, as far from the words as a row's pictures.
                <div key={groupIndex} className="mt-8 sm:col-span-2 sm:mt-14">
                  <VideoPlayer video={group.video} />
                </div>
              ) : "screens" in group ? (
                <div
                  key={groupIndex}
                  // With arrows, 56px from the words to the pictures.
                  className="mt-2 min-w-0 sm:col-span-2 sm:has-data-moves:mt-[calc(--spacing(2)+2px)]"
                >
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
type VideoBlock = Extract<CaseStudyBlock, { video: unknown }>;
type Text = Exclude<CaseStudyBlock, RowOfScreens | VideoBlock>;

function isScreens(block: CaseStudyBlock): block is RowOfScreens {
  return typeof block === "object" && "screens" in block;
}

function isVideo(block: CaseStudyBlock): block is VideoBlock {
  return typeof block === "object" && "video" in block;
}

/** A part's blocks in order, with texts that follow each other in one group. */
function groupBlocks(body: CaseStudyPart["body"]) {
  const groups: (RowOfScreens | VideoBlock | { texts: Text[] })[] = [];
  for (const block of body) {
    const last = groups.at(-1);
    if (isScreens(block) || isVideo(block)) groups.push(block);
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
    <ul
      role="list"
      // Tool names are brand names: not for auto-translation.
      translate={block.isNames ? "no" : undefined}
      className={`case-study-list max-w-[65ch] ${block.isNames ? "list-of-names" : ""}`}
    >
      {block.list.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** The full title, word for word. The client's name in it is not for auto-translation. */
function FullTitle({
  fullTitle,
  client,
}: {
  fullTitle: string;
  client?: string;
}) {
  if (!client) return fullTitle;
  const [before, after] = fullTitle.split(client);
  return (
    <>
      {before}
      <span translate="no">{client}</span>
      {after}
    </>
  );
}

/**
 * Role, years and status, then the tools. Each value has a visible label above
 * it. Missing facts are left out.
 */
function Facts({ project }: { project: Project }) {
  const { years, role, status, tools } = project;
  return (
    <dl className="case-study-facts">
      {role && (
        <div>
          <dt>{caseStudyPage.roleLabel}</dt>
          <dd>{role}</dd>
        </div>
      )}
      {years && (
        <div>
          <dt>{caseStudyPage.yearsLabel}</dt>
          <dd className="font-mono text-data">{formatYears(years)}</dd>
        </div>
      )}
      <div>
        <dt>{caseStudyPage.statusLabel}</dt>
        <dd>{status}</dd>
      </div>
      {tools && tools.length > 0 && (
        <div className="case-study-facts-tools">
          <dt>{caseStudyPage.toolsLabel}</dt>
          {/* Tool names are brand names: not for auto-translation. */}
          <dd translate="no">
            {/* Each tool stays whole on a line ("Gemini API"). */}
            {tools.map((tool, index) => (
              <span key={tool}>
                {index > 0 && ", "}
                <span className="whitespace-nowrap">{tool}</span>
              </span>
            ))}
          </dd>
        </div>
      )}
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
