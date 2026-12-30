import { Link } from "react-router";
import { frame, sections } from "../content/site";

/**
 * The home page's section links, shared by the sidebar and the menu. They
 * always point at the home page, so they work from every route. Nothing
 * renders until the first section ticket adds its section. `linkClassName`
 * changes the look of the links.
 */
export function SectionLinks({
  className = "",
  linkClassName,
}: {
  className?: string;
  linkClassName?: string;
}) {
  if (sections.length === 0) return null;
  return (
    <nav aria-label={frame.sectionsLabel} className={className}>
      <ul className="flex flex-col gap-3 font-heading">
        {sections.map(({ id, label }) => (
          <li key={id}>
            <Link to={{ pathname: "/", hash: id }} className={linkClassName}>
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
