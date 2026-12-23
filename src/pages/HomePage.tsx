import { Hero } from "../components/Hero";
import { site } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function HomePage() {
  useDocumentTitle(site.homeTitle);

  return (
    <main className="mx-auto max-w-3xl px-6">
      <Hero />
    </main>
  );
}
