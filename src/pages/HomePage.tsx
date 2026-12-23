import { site } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function HomePage() {
  useDocumentTitle(site.homeTitle);

  return (
    <main className="mx-auto max-w-prose px-6 py-16">
      <h1 translate="no">{site.name}</h1>
      <p className="mt-4 text-role">{site.roleLine}</p>
      <p className="mt-8">
        <a className="main-action" href={`mailto:${site.email}`}>
          {site.emailLinkLabel}
        </a>
      </p>
    </main>
  );
}
