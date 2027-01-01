import { aiContentGeneratorCaseStudy, type CaseStudy } from "./caseStudies";

/** Where a project stands. Planned projects are not projects yet: see upNext.ts. */
export type ProjectStatus = "Finished" | "Building";

/**
 * A real piece of software the owner built or is building. The card and the
 * case study show only the fields that are here: leave a field out until its
 * fact is known, and never fill it with a guess.
 */
export interface Project {
  /** Stable and URL-safe. It never changes once a case study uses it. */
  slug: string;
  /** The title on the card and the case study. */
  shortTitle: string;
  status: ProjectStatus;
  /** The formal title, word for word: the grey line under the case study's title. */
  fullTitle?: string;
  /** The company it was built for, as the full title spells it. */
  client?: string;
  /** No end year means the project is still going. */
  years?: { start: number; end?: number };
  role?: string;
  /** Three or four, the ones that matter most. */
  tools?: string[];
  /**
   * A screen for the card: its address and its alt text. The file is in
   * public/screens/, 720 × 405. Without one, the card says "No screens yet".
   */
  picture?: { file: string; alt: string };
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
    status: "Building",
  },
  {
    slug: "ai-content-generator",
    shortTitle: "AI Content Generator and Template Hub",
    status: "Finished",
    fullTitle:
      "AI-Driven Website Content Generator and Personalized Template Selection Hub for BoydTech Design",
    client: "BoydTech Design",
    years: { start: 2024, end: 2025 },
    role: "Sole developer",
    tools: ["PHP", "MySQL", "Bootstrap", "Gemini API"],
    picture: {
      file: "/screens/card-landing.webp",
      alt: "The BoydTech Design landing page, with its logo and the tagline “Websites, Marketing, Consulting”",
    },
    caseStudy: aiContentGeneratorCaseStudy,
  },
];
