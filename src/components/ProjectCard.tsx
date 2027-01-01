import { caseStudyPath, type Project } from "../content/projects";
import { caseStudyPage, projectsSection } from "../content/site";
import { formatYears } from "../formatYears";
import { PictureItem } from "./PictureItem";

/**
 * One project: its picture, or an empty drafting sheet until it has screens,
 * then its title and its years. A project without years shows its status
 * instead: a date is never guessed. Only a project with a case study opens.
 */
export function ProjectCard({ project }: { project: Project }) {
  const { slug, shortTitle, status, years, picture, caseStudy } = project;
  const headingId = `project-${slug}`;

  return (
    <article aria-labelledby={headingId}>
      <PictureItem
        picture={
          picture ? (
            <img
              src={picture.file}
              alt={picture.alt}
              width={720}
              height={405}
            />
          ) : (
            <p className="empty-sheet">{projectsSection.noScreens}</p>
          )
        }
        title={<h3 id={headingId}>{shortTitle}</h3>}
        line={years ? formatYears(years) : status}
        cover={
          caseStudy && {
            to: caseStudyPath(slug),
            label: caseStudyPage.cardLinkLabel,
            about: shortTitle,
          }
        }
      />
    </article>
  );
}
