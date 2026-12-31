/** One piece of a case study part: a paragraph, or a list of short items. */
export type CaseStudyBlock = string | { list: string[] };

/** One of a case study's eight parts: its heading, then its text. */
export interface CaseStudyPart {
  heading: string;
  body: CaseStudyBlock[];
}

/**
 * The eight parts of a case study, always all eight, in this order.
 * The project's facts for the title and meta row (titles, years, role,
 * status, the three or four main tools) are not here: they come from the
 * project in projects.ts, so the card and the page's top can't disagree.
 * The Tools part is the full list, not that short one.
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
      "A web platform for BoydTech Design, a web design company: clients describe their business and pick templates they like, and the developer gets an AI-drafted first take on the content. It was meant to give the developer complete input from the start.",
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
      "I was the only developer. I built the whole system: the pages, the server code and the database. My 3 group mates did the research and wrote the manuscript.",
    ],
  },
  {
    heading: "What I built",
    body: [
      "A platform with 2 sides: one for clients and one for the developer. Clients can:",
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
      "It isn’t a website builder, and it doesn’t make a finished website. It’s a step in the developer’s process. It was meant to give them complete input before the calls, so that the calls could be fewer and more focused.",
    ],
  },
  {
    heading: "How the AI step works",
    body: [
      "A fixed prompt is written into the PHP code. The client’s answers are saved first. When the developer opens that request, the PHP code sends the answers and a fixed prompt to the Gemini API, then saves the draft that comes back.",
      "Gemini sends back a draft: content suggestions and ideas for the client’s site, written with search engines in mind. The draft has its own page in the admin dashboard, where the developer can read it or generate a new one.",
      "The prompt is the same for every client; only the answers change. The draft is a starting point for the developer, not finished copy.",
    ],
  },
  {
    heading: "Results",
    body: [
      "The survey had 10 respondents who used the platform: 5 developers at BoydTech Design and 5 of its clients. All 10 are connected to the company, so it’s a small and friendly sample.",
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
      "I’d start with a written spec, before any code. It would cover the company’s goals and strategy, who uses each side, what the form asks, what the prompt sends and what a useful draft looks like, so every feature traces back to a real need.",
      "Then I’d choose the technical approach to fit those goals: the architecture, the tech stack, and the tools and frameworks, picked for being current, reliable and easy to maintain.",
      "And I’d rethink the AI itself. Instead of one prompt and one draft, I’d look at newer methods, like agents that gather what a business needs before writing, or automation that handles the steady work. I’d test which approach really solves the core problem, then build that, with every change checked and reviewed before it merges.",
    ],
  },
];
