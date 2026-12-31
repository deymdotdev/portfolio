import { Link } from "react-router";
import { site } from "../content/site";

/**
 * The owner's name at the top of the case study and the 404 below 1024px, for
 * a visitor who opens a shared link there. It looks like the sidebar's name,
 * links home and scrolls away. Its hairline answers the one over the footer,
 * so the page opens and closes the same way.
 */
export function NameLine() {
  return (
    <header className="border-b border-hairline py-6 lg:hidden">
      <p className="font-heading text-small-heading font-semibold">
        <Link
          to="/"
          translate="no"
          className="inline-block no-underline hover:underline active:underline"
        >
          {site.name}
        </Link>
      </p>
    </header>
  );
}
