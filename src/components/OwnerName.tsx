import { Link } from "react-router";
import { site } from "../content/site";

/**
 * The owner's name as the link home, in the sidebar and the name line. It has
 * no underline at rest: the accent underline shows on hover and press.
 */
export function OwnerName() {
  return (
    <p className="font-heading text-small-heading font-semibold">
      <Link
        to="/"
        translate="no"
        className="inline-block no-underline hover:underline active:underline"
      >
        {site.name}
      </Link>
    </p>
  );
}
