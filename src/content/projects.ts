import { aiContentGeneratorCaseStudy, type CaseStudy } from "./caseStudies";

/** Where a project stands. Planned projects are not projects yet: see upNext.ts. */
export type ProjectStatus = "Finished" | "Building";

/**
 * A real piece of software the owner built or is building. A card shows
 * only the fields that are here: leave a field out until its fact is known,
 * and never fill it with a guess.
 */
export interface Project {
  /** Stable and URL-safe. It never changes once a case study uses it. */
  slug: string;
  /** The title on the card. */
  shortTitle: string;
  /** One line on the card, under the title. */
  summary: string;
  status: ProjectStatus;
  /** The title on the case study, when it is longer than the short title. */
  fullTitle?: string;
  /** No end year means the project is still going. */
  years?: { start: number; end?: number };
  role?: string;
  /** Three or four, the ones that matter most. */
  tools?: string[];
  /** Only a finished project has one. Its address comes from the slug. */
  caseStudy?: CaseStudy;
}

/** A case study's address. It never changes once shared. */
export function caseStudyPath(slug: string) {
  return `/projects/${slug}`;
}

/**
 * The projects, in any order: the Projects section sorts them by its rule
 * (finished first, then newest first). Keep two projects in the order you
 * want them shown only when the rule can't tell them apart. (The daily time
 * record is listed first on purpose: the page test then proves the rule,
 * not this file's order, puts the capstone first.)
 */
export const projects: Project[] = [
  {
    slug: "daily-time-record",
    shortTitle: "Daily time record and payroll app",
    summary: "For a small business: tracks attendance and computes salaries",
    status: "Building",
  },
  {
    slug: "ai-content-generator",
    shortTitle: "AI Content Generator and Template Hub",
    summary:
      "Clients of a web design company describe their business and pick templates, and the developer gets AI-drafted content in one dashboard",
    status: "Finished",
    fullTitle:
      "AI-Driven Website Content Generator and Personalized Template Selection Hub for BoydTech Design",
    years: { start: 2024, end: 2025 },
    role: "Sole developer",
    tools: ["PHP", "MySQL", "JavaScript", "Gemini API"],
    caseStudy: aiContentGeneratorCaseStudy,
  },
];
