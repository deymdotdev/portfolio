import { Link } from "react-router";
import { EmailContact } from "../components/EmailContact";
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
      <div className="mt-4">
        <EmailContact variant="plain" />
      </div>
    </main>
  );
}
