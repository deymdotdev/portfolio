import { site } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function HomePage() {
  useDocumentTitle(`${site.name} · Front-end Developer`);

  return (
    <main className="mx-auto max-w-prose px-6 py-16">
      <h1 className="text-4xl font-semibold">{site.name}</h1>
      <p className="mt-4 text-lg">{site.roleLine}</p>
      <p className="mt-8">
        <a className="underline" href={`mailto:${site.email}`}>
          Email me
        </a>
      </p>
    </main>
  );
}
