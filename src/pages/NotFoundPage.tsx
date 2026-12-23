import { Link } from "react-router";
import { notFoundPage } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle(notFoundPage.title);

  return (
    <main className="mx-auto max-w-prose px-6 py-16">
      <h1>{notFoundPage.heading}</h1>
      <p className="mt-8">
        <Link to="/">{notFoundPage.homeLinkLabel}</Link>
      </p>
    </main>
  );
}
