import { Link } from "react-router";
import { frame, sections } from "../content/site";

/**
 * The home page's section links, shared by the sidebar and the menu. They
 * always point at the home page, so they work from every route. Nothing
 * renders until the first section ticket adds its section.
 */
export function SectionLinks({ className = "" }: { className?: string }) {
  if (sections.length === 0) return null;
  return (
    <nav aria-label={frame.sectionsLabel} className={className}>
      <ul className="flex flex-col gap-3 font-heading">
        {sections.map(({ id, label }) => (
          <li key={id}>
            <Link to={{ pathname: "/", hash: id }}>{label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
