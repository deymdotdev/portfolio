/** A picture of the project's real, working app, with the words it needs. */
export interface CaseStudyScreen {
  title: string;
  /** One short line under the title. */
  line: string;
  alt: string;
  files: ScreenFiles;
}

/** One screen's three pictures, by their addresses. The files are in public/screens/. */
export interface ScreenFiles {
  /** For the row: 720 × 405. */
  small: string;
  /** For the viewer: 2560 × 1440. */
  wide: string;
  /** For the viewer on phones, the app at phone size: 780 × 1688. */
  phone: string;
}

/** The project's video, with the words it needs. The files are in public/video/. */
export interface CaseStudyVideo {
  /** What the video is, for screen readers. */
  name: string;
  /** How long it is, rounded down, as browsers show it in the player. */
  length: string;
  /** An MP4, 1920 × 1080. Ask the owner before raising its size limit: check-public-files.ts. */
  file: string;
  /** The picture before it plays, a frame from the video: a WebP, 1536 × 864. */
  cover: string;
  /** What the video shows, in order, then what it sounds like. */
  textVersion: { steps: string[]; sound: string };
}

/**
 * One piece of a case study part: a paragraph, a list of short items, a quiet
 * note, a row of screens, or the video. In a list of names, such as tools, each
 * name stays on one line if the window has room and is never translated, and
 * phones show two columns. The row's name is for screen readers.
 */
export type CaseStudyBlock =
  | string
  | { list: string[]; isNames?: true }
  | { note: string }
  | { rowName: string; screens: CaseStudyScreen[] }
  | { video: CaseStudyVideo };

/** One of a case study's eight parts: its heading, then its text. */
export interface CaseStudyPart {
  heading: string;
  body: CaseStudyBlock[];
}

/**
 * The eight parts of a case study, always all eight, in this order.
 * The project's title and facts at the top of the page (titles, role, years,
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

function screenFiles(name: string): ScreenFiles {
  return {
    small: `/screens/${name}-small.webp`,
    wide: `/screens/${name}-wide.webp`,
    phone: `/screens/${name}-phone.webp`,
  };
}

/**
 * The capstone, built for BoydTech Design. Drafted from the owner's notes;
 * the owner rewrites and approves every line in the pull request.
 */
export const aiContentGeneratorCaseStudy: CaseStudy = [
  {
    heading: "Summary",
    body: [
      "A web platform for BoydTech Design, a web design company: clients describe their business and pick templates they like, and the developer gets an AI-drafted first take on the content. The platform was meant to give the developer complete input from the start.",
      {
        note: "The screens and the video on this page come from a private demo copy with made-up data. Its templates were made for the demo, and its AI drafts are real Gemini answers, saved in advance, from a newer model than the original’s.",
      },
      {
        video: {
          name: "The app at work, from a client’s answers to a first draft",
          length: "1:14",
          file: "/video/capstone.mp4",
          cover: "/video/capstone-cover.webp",
          textVersion: {
            steps: [
              "An app that helps plan a website. The client and all data are made up.",
              "The client, Kalmaro Paddle Tours, describes the business, then the visitors and the brand: “Calm, safe, local”. Then they send the form.",
              "The client browses the templates and picks Island Tours as a reference.",
              "The app saves the client’s answers. The developer opens the request, then Gemini writes a first draft.",
              "The developer opens Kalmaro’s request, reads the client’s answers, then reads the draft. It suggests four headlines.",
              "What happens next, outside the app: one headline, “Your Pace, Your Lagoon: Beginner-Friendly Kayaking Tours in Coron”, moves into an unfinished wireframe of a web page.",
              "From a few answers to a first draft.",
            ],
            sound:
              "The video has quiet music and soft typing and click sounds. Nobody speaks.",
          },
        },
      },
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
      {
        rowName: "Client side",
        screens: [
          {
            title: "Client form",
            line: "The business details come first.",
            alt: "The client form with the Business Information part filled in for Kalmaro Paddle Tours",
            files: screenFiles("01-client-form"),
          },
          {
            title: "Design feel",
            line: "Colors, symbols and designs the client likes.",
            alt: "The form's Design Feel and Visual Inspiration part, filled in",
            files: screenFiles("02-design-feel"),
          },
          {
            title: "Template hub",
            line: "Designs to browse, like and pick from.",
            alt: "The template hub: website templates, each with a Set as reference button",
            files: screenFiles("03-template-hub"),
          },
          {
            title: "Set as reference",
            line: "The client picks a design and adds a note.",
            alt: "A window with a note and a preview of the Island Tours template",
            files: screenFiles("04-set-as-reference"),
          },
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
      {
        rowName: "Developer side",
        screens: [
          {
            title: "Client requests",
            line: "One row for each form, with its status.",
            alt: "The admin list of client forms, with Kalmaro Paddle Tours at the top",
            files: screenFiles("05-client-requests"),
          },
          {
            title: "One client’s answers",
            line: "The whole form in one window.",
            alt: "The answers Kalmaro Paddle Tours gave, grouped by the form's parts",
            files: screenFiles("06-one-clients-answers"),
          },
          {
            title: "Template picks",
            line: "Which design each client chose.",
            alt: "The admin list of template picks, with template codes and statuses",
            files: screenFiles("07-template-picks"),
          },
          {
            title: "Template library",
            line: "Where the developer adds and edits templates.",
            alt: "The template upload panel, a table of templates with thumbnails",
            files: screenFiles("08-template-library"),
          },
        ],
      },
      "It isn’t a website builder, and it doesn’t make a finished website. It’s a step in the developer’s process. It was meant to give them complete input before the calls, so that the calls could be fewer and more focused.",
    ],
  },
  {
    heading: "How the AI step works",
    body: [
      "A fixed prompt is written into the PHP code. The client’s answers are saved first. When the developer opens the client’s request, the PHP code sends the answers and that prompt to the Gemini API, then saves the draft that comes back.",
      "Gemini sends back a draft: content suggestions and ideas for the client’s site, written with search engines in mind. The draft has its own page in the admin dashboard, where the developer can read it or generate a new one.",
      {
        rowName: "AI step",
        screens: [
          {
            title: "AI draft",
            line: "Headline options for the client’s site.",
            alt: "The saved AI draft for Kalmaro Paddle Tours, starting with homepage headline options",
            files: screenFiles("09-ai-draft"),
          },
          {
            title: "Suggested sections",
            line: "Further down the same draft.",
            alt: "The same draft further down: suggested website sections and button texts",
            files: screenFiles("10-suggested-sections"),
          },
          {
            title: "Draft history",
            line: "Each saved draft, with its date and model.",
            alt: "The history window with a saved draft, its date and the model that wrote it",
            files: screenFiles("11-draft-history"),
          },
        ],
      },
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
          "cPanel",
        ],
        isNames: true,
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
