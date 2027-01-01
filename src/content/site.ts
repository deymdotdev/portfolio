const name = "Mhel Gruezo";
const role = "Front-end Developer";

/** The owner's details and the hero's words, reused across the site. */
export interface Site {
  name: string;
  /** The short role, shown beside the name in the sidebar and the browser title. */
  role: string;
  /** The hero's largest text, in its phrases. It breaks between them, where they fit. */
  headline: string[];
  /** One short, personal line that supports the headline. */
  heroIntroduction: string;
  /**
   * The status line, in its parts. It reads as one line joined by " · ",
   * and breaks only after a "·", so each part stays whole.
   */
  statusLine: string[];
  /**
   * The status line as the hero's two facts, below 1024px, in parts that stay
   * whole where they fit. When one changes, so does the other.
   */
  heroStatus: string[][];
  email: string;
  /** The resume PDF's address. The file is in public/. */
  resumeFile: string;
  links: {
    github: string;
    linkedin: string;
    credly: string;
    /** The site's own public repo, for "How I built this". */
    repo: string;
  };
  homeTitle: string;
  emailLinkLabel: string;
}

export const site: Site = {
  name,
  role,
  headline: [
    "I’m a front-end developer",
    "building seamless websites",
    "with AI workflows",
  ],
  heroIntroduction:
    "I enjoy shaping rough ideas into fast, user-friendly websites.",
  statusLine: [
    "Available now",
    "junior front-end roles",
    "remote or on-site",
    "Philippines (UTC+8)",
  ],
  heroStatus: [
    ["Available now,", "junior front-end roles"],
    ["Remote or on-site,", "Philippines (UTC+8)"],
  ],
  email: "mhelgruezo@gmail.com",
  resumeFile: "/Mhel-Gruezo-Resume.pdf",
  links: {
    github: "https://github.com/deymdotdev",
    linkedin: "https://www.linkedin.com/in/mhelgruezo",
    credly: "https://www.credly.com/users/mhelgruezo",
    repo: "https://github.com/deymdotdev/portfolio",
  },
  homeTitle: `${name} · ${role}`,
  emailLinkLabel: "Email me",
};

/** The home page sections, in home order. Each section ticket adds its own. */
export type SectionId = "projects" | "how-i-work" | "experience" | "about";
export const sections: { id: SectionId; label: string }[] = [
  { id: "projects", label: "Projects" },
  { id: "how-i-work", label: "How I work" },
  { id: "experience", label: "Experience" },
  { id: "about", label: "About" },
];

/** The Projects section's own words. The projects are in projects.ts. */
export const projectsSection = {
  heading: "Projects",
  upNextHeading: "Up next",
  /** The placeholder: fills a card's picture until real screens exist. */
  noScreens: "No screens yet",
  /** The names of the row's two arrows, for screen readers. */
  arrowLabels: { back: "Previous project", on: "Next project" },
  /** Years with no end year: the project is still going. */
  ongoing: (start: number) => `Since ${start}`,
};

/**
 * The Experience section's own words. The jobs and education are in
 * experience.ts, the certificates in certificates.ts.
 */
export const experienceSection = {
  heading: "Experience",
  workHeading: "Work",
  educationHeading: "Education",
  certificatesHeading: "Certificates",
  verifyLabel: "Verify",
  credlyLinkLabel: "All my badges on Credly",
  resumeLinkLabel: "Full details in my resume (PDF)",
};

/** The words of the frame: sidebar, bottom bar and footer. */
export const frame = {
  skipLink: "Skip to content",
  sectionsLabel: "Sections",
  /** The bottom bar's first item. Its last one is called what the footer is. */
  homeLabel: "Home",
  contactLabel: "Contact links",
  footerHeading: "Contact",
  githubLabel: "GitHub",
  linkedinLabel: "LinkedIn",
  repoLinkLabel: "How I built this",
  /** The theme switch: its name for screen readers, and one for each icon. */
  themeLabel: "Theme",
  themeChoices: { light: "Light", system: "System", dark: "Dark" },
};

/** The resume link's words. Experience has its own label. */
export const resumeLink = {
  label: "Resume (PDF)",
  /** Follows the label for screen readers. Never visible. */
  newTabNote: ", opens in a new tab",
};

/** The email component's words, the same in every location. */
export const emailContact = {
  copyLabel: "Copy address",
  copied: "Copied",
  copyFailed:
    "Couldn’t copy. The address is selected, so you can copy it yourself.",
  /** In the hero, after a click on "Email me". */
  hintQuestion: "No mail app opened?",
  hintCopyLabel: "Copy the address",
};

/** The words every case study page shares. Its text is in caseStudies.ts. */
export const caseStudyPage = {
  title: (shortTitle: string) => `${shortTitle} · ${name}`,
  /** Shown after a left arrow, which is drawn, not typed: the fonts have no "←". */
  backLinkLabel: "Projects",
  /** Labels over the facts at the top of the page. */
  roleLabel: "Role",
  yearsLabel: "Years",
  statusLabel: "Status",
  toolsLabel: "Tools",
  /** The names of a row's two arrows, for screen readers. The page has three rows. */
  arrowLabels: (rowName: string) => ({
    back: `Previous screen: ${rowName}`,
    on: `Next screen: ${rowName}`,
  }),
  /** In the middle of a screen's picture: it opens the viewer. */
  screenLabel: "View",
  /** On the video's cover: it starts the video. */
  playLabel: "Play video",
  /** Under the video: it opens the video's story in words. */
  textVersionLabel: "Text version",
  ending:
    "If you’d like to talk about this project, or about a role on your team, email me.",
  /** The card link's text, in the middle of the card's picture. */
  cardLinkLabel: "Read the case study",
};

/** The words of the viewer, which shows a case study's screens large. */
export const screenViewer = {
  previousLabel: "Previous",
  nextLabel: "Next",
  closeLabel: "Close",
  /** On touch screens: the screens side by side, for a swipe. For screen readers. */
  trackLabel: "All screens",
  count: (place: number, all: number) => `${place} of ${all}`,
};

export const notFoundPage = {
  title: `Page not found · ${name}`,
  heading: "Page not found",
  message:
    "This page doesn’t exist. It may have moved, or the address has a typo.",
  homeLinkLabel: "Go to the home page",
};
