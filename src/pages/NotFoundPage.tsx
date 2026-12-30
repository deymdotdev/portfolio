import { Link } from "react-router";
import { EmailContact } from "../components/EmailContact";
import { notFoundPage } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle(notFoundPage.title);

  return (
    <section aria-labelledby="not-found-heading" className="pt-16 sm:pt-24">
      <h1 id="not-found-heading">{notFoundPage.heading}</h1>
      <p className="mt-4 max-w-[65ch]">{notFoundPage.message}</p>
      <p className="mt-8">
        <Link to="/" className="stand-alone-link">
          <span>{notFoundPage.homeLinkLabel}</span>
        </Link>
      </p>
      <div className="mt-4">
        <EmailContact variant="plain" />
      </div>
    </section>
  );
}
