import { site } from "../content/site";
import { StatusLine } from "./StatusLine";

export function Hero() {
  return (
    <section aria-labelledby="hero-name" className="pt-16 pb-12 sm:pt-24">
      <h1 id="hero-name" translate="no">
        {site.name}
      </h1>
      <p className="mt-3 max-w-[65ch] text-role">{site.roleLine}</p>
      <p className="mt-6 max-w-[65ch]">{site.heroIntroduction}</p>

      {/* The resume ticket adds "Resume (PDF)" as the second action here.
          No address or copy button: nothing competes with the main action. */}
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <a className="main-action" href={`mailto:${site.email}`}>
          {site.emailLinkLabel}
        </a>
      </div>

      {/* From 1024px the sidebar shows the status line instead. */}
      <StatusLine className="mt-8 lg:hidden" />
    </section>
  );
}
