const repo = "https://github.com/deymdotdev/portfolio";

/**
 * A permalink into this repo: one commit, issue or pull request. A file on
 * main is not allowed, because main changes and the example would stop
 * showing what its sentence describes.
 */
export type RepoPermalink =
  | `${typeof repo}/commit/${string}`
  | `${typeof repo}/issues/${number}`
  | `${typeof repo}/pull/${number}`
  | `${typeof repo}/pull/${number}/commits/${string}`;

/** One step of the workflow, backed by a real example from this repo. */
export interface HowIWorkStep {
  title: string;
  /** What happens in this step, in one sentence. */
  sentence: string;
  /** The real example the link opens, in a few words. */
  example: string;
  link: RepoPermalink;
}

/**
 * The How I work section, in order. Drafted by an agent from the repo's
 * history; the owner rewrites and approves every line in the pull request.
 */
export const howIWork = {
  heading: "How I work",
  /** Visible text of every step's link. Its full name adds the step's title. */
  stepLinkLabel: "See this step",
  caption:
    "Agents draft the code. I own what ships: I plan each change in a written spec, review every diff before it merges, and can explain any line on this site. The whole process is public, from brief to pull request.",
  steps: [
    {
      title: "Brief",
      sentence:
        "Before any planning, I write down the problem, my goals and what I won’t build.",
      example: "The brief for this site.",
      link: `${repo}/commit/4fbf551cc67c6a21e8b5f0197c335d4471b669ac`,
    },
    {
      title: "Grilling",
      sentence:
        "An agent questions my plan one decision at a time, until nothing is left open.",
      example:
        "The decisions from milestone 1’s grilling: a glossary, two decision records and an updated brief.",
      link: `${repo}/commit/193b91edddca259f2811738b23c79147a3eadf3b`,
    },
    {
      title: "Spec",
      sentence:
        "I write the decisions into one spec: what the milestone builds, and why.",
      example: "The milestone 1 spec.",
      link: `${repo}/issues/1`,
    },
    {
      title: "Tickets",
      sentence:
        "I split the spec into small tickets, each with a list of what must be true when it’s done.",
      example: "The ticket for the Experience and About sections.",
      link: `${repo}/issues/9`,
    },
    {
      title: "Agent drafts",
      sentence:
        "An agent drafts the code and its tests for one ticket, on a branch of its own.",
      example: "The agent’s first draft of the Experience and About sections.",
      link: `${repo}/pull/23/commits/c3ab27eafbcc911d140c2c0894f759dc45445197`,
    },
    {
      title: "Checks and my review",
      sentence:
        "Lint, types, format, PDF metadata, build, and browser and accessibility tests run on every change, and I read the whole diff and ask for fixes until I can explain each line.",
      example:
        "The Experience and About pull request, with its checks and the fixes I asked for.",
      link: `${repo}/pull/23`,
    },
    {
      title: "Merge and release",
      sentence:
        "I merge each pull request myself, and release a version by hand when a milestone is done.",
      example: "A merged pull request: the resume links.",
      link: `${repo}/pull/24`,
    },
  ] satisfies HowIWorkStep[],
};
