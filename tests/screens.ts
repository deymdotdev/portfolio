/** The case study's 11 screens as ticket #41 approved them, by the row they sit in. */
export const screenRows = [
  {
    row: "Client side",
    part: "What I built",
    after: "send a message through a contact form",
    before: "The developer works in an admin dashboard with:",
    screens: [
      {
        file: "01-client-form",
        title: "Client form",
        line: "The business details come first.",
        alt: "The client form with the Business Information part filled in for Kalmaro Paddle Tours",
      },
      {
        file: "02-design-feel",
        title: "Design feel",
        line: "Colors, symbols and designs the client likes.",
        alt: "The form's Design Feel and Visual Inspiration part, filled in",
      },
      {
        file: "03-template-hub",
        title: "Template hub",
        line: "Designs to browse, like and pick from.",
        alt: "The template hub: website templates, each with a Set as reference button",
      },
      {
        file: "04-set-as-reference",
        title: "Set as reference",
        line: "The client picks a design and adds a note.",
        alt: "A window with a note and a preview of the Island Tours template",
      },
    ],
  },
  {
    row: "Developer side",
    part: "What I built",
    after: "the contact form messages",
    before: "It isn’t a website builder",
    screens: [
      {
        file: "05-client-requests",
        title: "Client requests",
        line: "One row for each form, with its status.",
        alt: "The admin list of client forms, with Kalmaro Paddle Tours at the top",
      },
      {
        file: "06-one-clients-answers",
        title: "One client’s answers",
        line: "The whole form in one window.",
        alt: "The answers Kalmaro Paddle Tours gave, grouped by the form's parts",
      },
      {
        file: "07-template-picks",
        title: "Template picks",
        line: "Which design each client chose.",
        alt: "The admin list of template picks, with template codes and statuses",
      },
      {
        file: "08-template-library",
        title: "Template library",
        line: "Where the developer adds and edits templates.",
        alt: "The template upload panel, a table of templates with thumbnails",
      },
    ],
  },
  {
    row: "AI step",
    part: "How the AI step works",
    after: "Gemini sends back a draft",
    before: "The prompt is the same for every client",
    screens: [
      {
        file: "09-ai-draft",
        title: "AI draft",
        line: "Headline options for the client’s site.",
        alt: "The saved AI draft for Kalmaro Paddle Tours, starting with homepage headline options",
      },
      {
        file: "10-suggested-sections",
        title: "Suggested sections",
        line: "Further down the same draft.",
        alt: "The same draft further down: suggested website sections and button texts",
      },
      {
        file: "11-draft-history",
        title: "Draft history",
        line: "Each saved draft, with its date and model.",
        alt: "The history window with a saved draft, its date and the model that wrote it",
      },
    ],
  },
];

export const allScreens = screenRows.flatMap(({ screens }) => screens);
