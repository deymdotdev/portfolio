/** A past job. The line describes the general role only. */
export interface Job {
  role: string;
  company: string;
  /** As shown, for example "Oct 2022 – Feb 2023". */
  dates: string;
  line: string;
}

export interface Education {
  degree: string;
  school: string;
  /** The year of graduation. */
  year: number;
  honor: string;
}

/**
 * Past jobs, newest first. Drafted from the owner's notes; the owner
 * rewrites and approves every line in the pull request.
 */
export const jobs: Job[] = [
  {
    role: "Digital Content Operations Intern",
    company: "Ollopa Corporation",
    dates: "Oct 2022 – Feb 2023",
    line: "I did design work for digital content: layout, color and typography.",
  },
  {
    role: "Technical Support",
    company: "Gemalto / Nextix",
    dates: "Apr – May 2019",
    line: "I gave on-call support for the voter registration verification system during the national elections.",
  },
];

/** Shown after the jobs. It has no dates on purpose. */
export const sinceGraduating =
  "Since graduating: self-study in React, TypeScript and AI-assisted development.";

export const education: Education = {
  degree: "BS Information Technology",
  school: "AMA University",
  year: 2025,
  honor: "Dean’s Lister 2020–2021",
};
