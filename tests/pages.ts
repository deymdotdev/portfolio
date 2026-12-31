/**
 * Every page the site has, with its expected browser title. The page tests and
 * the pull request screenshots both read this list, so a new route goes here once.
 */
export const pages = [
  { name: "home", path: "/", title: "Mhel Gruezo · Front-end Developer" },
  {
    name: "case-study",
    path: "/projects/ai-content-generator",
    title: "AI Content Generator and Template Hub · Mhel Gruezo",
  },
  {
    name: "404",
    path: "/no-such-page",
    title: "Page not found · Mhel Gruezo",
  },
];

/**
 * The page's background in each mode, as a browser gives it. A test that needs
 * a dark page checks this: a dark device alone doesn't prove that it got one.
 */
export const pageColors = {
  light: "rgb(244, 242, 238)", // #F4F2EE
  dark: "rgb(23, 23, 23)", // #171717
};
