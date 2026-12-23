import { projectsSection } from "./content/site";
import type { Project } from "./content/projects";

/** "2024–2025", "2025", or "Since 2026" for a project still going. */
export function formatYears({ start, end }: NonNullable<Project["years"]>) {
  if (end === undefined) return projectsSection.ongoing(start);
  if (end === start) return String(start);
  return `${start}–${end}`;
}
