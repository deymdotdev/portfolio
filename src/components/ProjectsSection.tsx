import { projects } from "../content/projects";
import { projectsSection } from "../content/site";
import { upNext } from "../content/upNext";
import { orderProjects } from "../projectOrder";
import { PictureRow } from "./PictureRow";
import { ProjectCard } from "./ProjectCard";

/** One row: the project cards in rule order, then Up next as its last stop. */
export function ProjectsSection() {
  return (
    <section id="projects" aria-labelledby="projects-heading" className="mt-12">
      <PictureRow
        heading={<h2 id="projects-heading">{projectsSection.heading}</h2>}
        label={projectsSection.heading}
        arrowLabels={projectsSection.arrowLabels}
      >
        {orderProjects(projects).map((project) => (
          <li key={project.slug}>
            <ProjectCard project={project} />
          </li>
        ))}
        {upNext.length > 0 && (
          <li className="up-next">
            <section aria-labelledby="up-next-heading">
              <h3 id="up-next-heading">{projectsSection.upNextHeading}</h3>
              <ul role="list">
                {upNext.map(({ title, line }) => (
                  <li key={title}>
                    <h4>{title}</h4>
                    <p className="text-muted">{line}</p>
                  </li>
                ))}
              </ul>
            </section>
          </li>
        )}
      </PictureRow>
    </section>
  );
}
