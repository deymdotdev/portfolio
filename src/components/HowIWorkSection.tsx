import { howIWork } from "../content/howIWork";
import { frame, site } from "../content/site";

/**
 * The owner's workflow as a plain ordered list, each step with a real
 * example from the repo. The list's own numbers hang in mono, because they
 * are data. From 640px each step's title sits in the left column and its
 * text starts where the project cards' text starts.
 */
export function HowIWorkSection() {
  return (
    <section
      id="how-i-work"
      aria-labelledby="how-i-work-heading"
      className="mt-24"
    >
      <h2 id="how-i-work-heading">{howIWork.heading}</h2>

      {/* The native markers stay, so the numbers are the list's own: each
          item stays a list item and the grid sits inside it. */}
      <ol className="mt-8 flex list-decimal flex-col gap-8 pl-8 sm:pl-0 marker:font-mono marker:text-data marker:text-muted">
        {howIWork.steps.map(({ title, sentence, example, link }) => (
          <li key={title}>
            <div className="sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <h3>{title}</h3>
              <div className="mt-2 sm:mt-0 sm:px-6">
                <p className="max-w-[65ch]">{sentence}</p>
                <p className="mt-2 max-w-[65ch] font-heading text-small text-muted">
                  {example}{" "}
                  {/* The step is in the link's name, so each link makes sense
                      on its own in a screen reader's list of links. */}
                  <a
                    href={link}
                    aria-label={`${howIWork.stepLinkLabel}: ${title}`}
                    className="whitespace-nowrap"
                  >
                    {howIWork.stepLinkLabel}
                  </a>
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="sm:col-start-2 sm:px-6">
          <p className="max-w-[65ch]">{howIWork.caption}</p>
          <p className="mt-4 font-heading text-small">
            <a href={site.links.repo}>{frame.repoLinkLabel}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
