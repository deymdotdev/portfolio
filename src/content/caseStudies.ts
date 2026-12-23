/** One piece of a case study part: a paragraph, or a list of short items. */
export type CaseStudyBlock = string | { list: string[] };

/** One of a case study's eight parts: its heading, then its text. */
export interface CaseStudyPart {
  heading: string;
  body: CaseStudyBlock[];
}

/**
 * The eight parts of a case study, always all eight, in this order.
 * The project's facts (titles, years, role, status, tools) are not here:
 * they come from the project in projects.ts, so the card and the case
 * study can never disagree.
 */
export type CaseStudy = [
  summary: CaseStudyPart,
  problem: CaseStudyPart,
  role: CaseStudyPart,
  built: CaseStudyPart,
  aiStep: CaseStudyPart,
  results: CaseStudyPart,
  tools: CaseStudyPart,
  today: CaseStudyPart,
];

/**
 * The capstone, built for BoydTech Design. Drafted from the owner's notes;
 * the owner rewrites and approves every line in the pull request.
 */
export const aiContentGeneratorCaseStudy: CaseStudy = [
  {
    heading: "Summary",
    body: [
      "A web platform for BoydTech Design, a web design company: clients describe their business and pick templates they like, so the developer starts with complete input and an AI-drafted first take on the content.",
    ],
  },
  {
    heading: "The problem",
    body: [
      "BoydTech Design builds websites for its clients in WordPress. To tailor a site, the developer needs to know the client’s business and what they want from it.",
      "Calls and meetings are normal, but many clients find it hard to say what they want, or to give everything a tailored site needs. So the input came in by hand, a piece at a time, and it was often inconsistent. That communication is the problem this project set out to solve.",
    ],
  },
  {
    heading: "My role",
    body: [
      "This was my BS Information Technology capstone at AMA University, built for BoydTech Design as a real partner company.",
      "I was the only developer. I built the whole system: the pages, the server code and the database. My three group mates did the research and wrote the manuscript.",
      "It was my first coding project. I typed most of it by hand, and asked ChatGPT about some parts to move faster.",
    ],
  },
  {
    heading: "What I built",
    body: [
      "A platform with two sides: one for clients and one for the developer. Clients can:",
      {
        list: [
          "register and log in",
          "fill in a form about their business and what they want",
          "browse a template library and pick the templates that match their taste",
          "send a message through a contact form",
        ],
      },
      "The developer works in an admin dashboard with:",
      {
        list: [
          "the list of registered clients",
          "each client’s form answers, template picks and AI-drafted content",
          "a panel to upload new templates",
          "the contact form messages",
        ],
      },
      "It isn’t a website builder, and it doesn’t make a finished website. It’s a step in the developer’s process: complete input before the calls, so the calls are fewer and more focused.",
    ],
  },
  {
    heading: "How the AI step works",
    body: [
      "A fixed prompt is written into the PHP code. When a client sends the form, the PHP code takes their answers and sends them, with that prompt, to the Gemini API.",
      "Gemini sends back a draft: content suggestions and ideas for the client’s site, written with search results in mind. The draft appears in the admin dashboard, next to the rest of what the client sent.",
      "The prompt is the same for every client; only the answers change. The draft is a starting point for the developer, not finished copy.",
    ],
  },
  {
    heading: "Results",
    body: [
      "Ten people used the platform and answered a survey: five developers at BoydTech Design and five of its clients. All ten are connected to the company, so it’s a small and friendly sample.",
      {
        list: [
          "Survey: 4.29/5 from 10 respondents",
          "Final oral defense: 94% (three-member panel)",
        ],
      },
    ],
  },
  {
    heading: "Tools",
    body: [
      {
        list: [
          "PHP",
          "MySQL",
          "HTML",
          "CSS",
          "JavaScript",
          "Bootstrap",
          "Gemini 2.5 Flash",
        ],
      },
    ],
  },
  {
    heading: "How I’d build it today",
    body: [
      "I’d start with a written spec, before any code: who uses each side, what the form asks, what the prompt sends and what a useful draft looks like.",
      "I’d build the pages with React and TypeScript and style them with Tailwind CSS, so the form, the templates and the dashboard share typed data.",
      "I’d add tests that run on every change, including browser tests for the client form and the dashboard. And I’d work the way I built this site: one planned change at a time, each one checked and reviewed before it merges.",
    ],
  },
];
