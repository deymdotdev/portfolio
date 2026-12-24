/** A past job: the facts only. The resume holds the details. */
export interface Job {
  role: string;
  company: string;
  /** As shown, for example "Oct 2022 – Feb 2023". */
  dates: string;
}

export interface Education {
  degree: string;
  school: string;
  /** The year of graduation. */
  year: number;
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
  },
  {
    role: "Technical Support",
    company: "Gemalto / Nextix",
    dates: "Apr – May 2019",
  },
];

/** Shown after the jobs. It has no dates on purpose. */
export const sinceGraduating =
  "Since graduating: self-study in React, TypeScript, design principles and AI-assisted development.";

export const education: Education = {
  degree: "BS Information Technology",
  school: "AMA University",
  year: 2025,
};
