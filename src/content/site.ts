const name = "Mhel Gruezo";

/** The owner's details and the hero's words, reused across the site. */
export interface Site {
  name: string;
  roleLine: string;
  /** One short, personal line that supports the role line. */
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
    "I’m a front-end developer who builds with AI agents, from planning to code review.",
  heroIntroduction:
    "I enjoy shaping a rough idea into a website that’s clear, fast and easy to use.",
  statusLine:
    "Available now for junior front-end roles · remote or on-site · Quezon City (PH\u00A0time)",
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
    "Couldn’t copy. The address is selected, so you can copy it yourself.",
};

export const notFoundPage = {
  title: `Page not found · ${name}`,
  heading: "Page not found",
  homeLinkLabel: "Go to the home page",
};
