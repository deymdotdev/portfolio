import { Fragment, useRef, useState } from "react";
import { site } from "../content/site";
import { usePhraseBreaks } from "../usePhraseBreaks";
import { EmailHint } from "./EmailHint";
import { ResumeLink } from "./ResumeLink";

/** The name is the page's main heading, but the headline is its largest text. */
export function Hero() {
  const [emailClicked, setEmailClicked] = useState(false);
  const name = useRef<HTMLHeadingElement>(null);
  const headline = useRef<HTMLParagraphElement>(null);
  usePhraseBreaks(headline, name);

  return (
    <section aria-labelledby="hero-name" className="pt-16 pb-4 sm:pt-24">
      <h1
        ref={name}
        id="hero-name"
        translate="no"
        className="text-role tracking-[-0.01em]"
      >
        {site.name}
      </h1>
      <p ref={headline} className="mt-3 headline">
        {site.headline.map((phrase, index) => (
          <Fragment key={phrase}>
            {index > 0 && " "}
            <span>{phrase}</span>
          </Fragment>
        ))}
      </p>
      <p className="mt-6 max-w-[65ch] text-pretty">{site.heroIntroduction}</p>

      {/* No address or copy button at rest: nothing competes with the main action. */}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <a
          className="main-action crossed-corners"
          href={`mailto:${site.email}`}
          onClick={() => setEmailClicked(true)}
        >
          {site.emailLinkLabel}
        </a>
        <ResumeLink className="quiet-action crossed-corners" />
      </div>
      <EmailHint shown={emailClicked} />

      {/* From 1024px the sidebar shows the status line instead. role="list":
          Safari stops announcing a list once its markers are removed, and
          Tailwind removes them. */}
      <ul role="list" className="mt-10 status-frame lg:hidden">
        {/* A part breaks inside itself only when it is wider than the frame. */}
        {site.heroStatus.map((parts) => (
          <li key={parts[0]}>
            {parts.map((part, index) => (
              <Fragment key={part}>
                {index > 0 && " "}
                <span className="inline-block">{part}</span>
              </Fragment>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
