import type { Project, ProjectStatus } from "./content/projects";

const groupOrder: Record<ProjectStatus, number> = { Finished: 0, Building: 1 };

/**
 * The order of the project cards: finished projects first, then projects in
 * progress. Within each group, newest first: by end year, then start year,
 * both descending. A project still going (no end year) counts as newest.
 * A project with no years goes last in its group, since nothing says how new
 * it is. Ties keep their order in the content file (the sort is stable).
 */
export function orderProjects(projects: readonly Project[]): Project[] {
  return [...projects].sort(
    (a, b) =>
      groupOrder[a.status] - groupOrder[b.status] ||
      newestFirst(endYear(a), endYear(b)) ||
      newestFirst(startYear(a), startYear(b)),
  );
}

// Compares rather than subtracts: Infinity - Infinity is NaN, not 0.
function newestFirst(a: number, b: number) {
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

function endYear({ years }: Project) {
  if (!years) return -Infinity;
  return years.end ?? Infinity;
}

function startYear({ years }: Project) {
  return years?.start ?? -Infinity;
}
