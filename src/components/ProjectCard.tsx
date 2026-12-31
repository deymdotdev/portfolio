import { Link } from "react-router";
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
              loading="lazy"
              className="dark:brightness-86"
            />
          ) : (
            <p className="empty-sheet">{projectsSection.noScreens}</p>
          )
        }
        title={<h3 id={headingId}>{shortTitle}</h3>}
        line={years ? formatYears(years) : status}
        cover={
          caseStudy && (
            // The title is in the link's name, so it makes sense on its own,
            // as in a screen reader's list of links. The name starts with the
            // visible words.
            <Link
              to={caseStudyPath(slug)}
              aria-label={`${caseStudyPage.cardLinkLabel}: ${shortTitle}`}
              className="picture-cover"
            >
              <span>{caseStudyPage.cardLinkLabel}</span>
            </Link>
          )
        }
      />
    </article>
  );
}
