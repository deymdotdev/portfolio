import { projects } from "../content/projects";
import { projectsSection } from "../content/site";
import { upNext } from "../content/upNext";
import { orderProjects } from "../projectOrder";
import { ProjectCard } from "./ProjectCard";

/**
 * The project cards in rule order, then the Up next lines. From 640px the
 * Up next heading sits over the cards' image column and its lines start
 * where the cards' text starts, so the list keeps the cards' grid.
 */
export function ProjectsSection() {
  return (
    <section id="projects" aria-labelledby="projects-heading" className="mt-12">
      <h2 id="projects-heading">{projectsSection.heading}</h2>

      {/* role="list": Safari stops announcing a list once its markers are
          removed, and Tailwind removes them. */}
      <ul role="list" className="mt-8 flex flex-col gap-8">
        {orderProjects(projects).map((project) => (
          <li key={project.slug}>
            <ProjectCard project={project} />
          </li>
        ))}
      </ul>

      {upNext.length > 0 && (
        <section
          aria-labelledby="up-next-heading"
          className="mt-12 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <h3 id="up-next-heading">{projectsSection.upNextHeading}</h3>
          <ul role="list" className="mt-4 flex flex-col gap-4 sm:mt-0 sm:px-6">
            {upNext.map(({ title, line }) => (
              <li key={title}>
                <h4>{title}</h4>
                <p className="max-w-[65ch]">{line}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
