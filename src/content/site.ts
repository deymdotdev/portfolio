const name = "Mhel Gruezo";

/** The owner's details and the hero's words, reused across the site. */
export interface Site {
  name: string;
  roleLine: string;
  /** Two sentences: what the owner does now, and where the proof is. */
  heroIntroduction: string;
  statusLine: string;
  email: string;
  links: {
    github: string;
    linkedin: string;
    credly: string;
  };
  homeTitle: string;
  emailLinkLabel: string;
}

export const site: Site = {
  name,
  roleLine:
    "Front-end developer. I plan the work, direct AI agents, and review every change before it ships.",
  heroIntroduction:
    "I build websites with React, TypeScript and Tailwind CSS, and I start every change from a written plan. The proof is in my projects below and in this site's public repo, where you can follow each change from plan to pull request.",
  statusLine:
    "Available now for junior front-end roles · remote or on-site · Quezon City (PH time)",
  email: "mhelgruezo@gmail.com",
  links: {
    github: "https://github.com/deymdotdev",
    linkedin: "https://www.linkedin.com/in/mhelgruezo",
    credly: "https://www.credly.com/users/mhel-albert-gruezo",
  },
  homeTitle: `${name} · Front-end Developer`,
  emailLinkLabel: "Email me",
};

/** The email component's words, the same in every location. */
export const emailContact = {
  copyLabel: "Copy address",
  copied: "Copied",
  copyFailed:
    "Couldn't copy. The address is selected, so you can copy it yourself.",
};

export const notFoundPage = {
  title: `Page not found · ${name}`,
  heading: "Page not found",
  homeLinkLabel: "Go to the home page",
};
