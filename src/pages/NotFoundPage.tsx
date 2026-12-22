import { Link } from "react-router";
import { site } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle(`Page not found · ${site.name}`);

  return (
    <main className="mx-auto max-w-prose px-6 py-16">
      <h1 className="text-4xl font-semibold">Page not found</h1>
      <p className="mt-8">
        <Link className="underline" to="/">
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
