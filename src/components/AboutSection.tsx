import { Fragment } from "react";
import { about } from "../content/about";

/**
 * Who the owner is, and the current stack as a plain list. From 640px the
 * list sits in the narrow left column and the text starts where the project
 * cards' text starts. On phones the text comes first, as in the HTML, and the
 * list has two columns, or one where large browser text leaves no room for two:
 * 4.75rem just fits the longest single word, "TypeScript".
 */
export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-heading" className="mt-24">
      <h2 id="about-heading">{about.heading}</h2>

      <div className="mt-8 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-4 sm:col-start-2 sm:px-6">
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph} className="max-w-[65ch]">
              <WithFullName text={paragraph} />
            </p>
          ))}
        </div>

        <div className="mt-8 sm:col-start-1 sm:row-start-1 sm:mt-0">
          <h3 id="stack-heading">{about.stackHeading}</h3>
          {/* role="list": Safari stops announcing a list once its markers are
              removed, and Tailwind removes them. The items are product names:
              not for auto-translation. */}
          <ul
            role="list"
            aria-labelledby="stack-heading"
            translate="no"
            className="mt-4 columns-[2_4.75rem] font-heading text-small sm:columns-1"
          >
            {about.stack.map((item) => (
              <li key={item} className="break-inside-avoid pb-1">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** All of the text, with the owner's full name kept out of auto-translation. */
function WithFullName({ text }: { text: string }) {
  return text.split(about.fullName).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <span translate="no">{about.fullName}</span>}
      {part}
    </Fragment>
  ));
}
