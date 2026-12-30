import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";
import { Link } from "react-router";
import { frame, site } from "../content/site";
import { ResumeLink } from "./ResumeLink";
import { SectionLinks } from "./SectionLinks";

/**
 * The frame below 1024px: fixed at the top, with the name and a Menu button.
 * The menu holds the sidebar's links. It closes when a link is chosen and on
 * Escape, and focus goes back to the Menu button. It also closes when focus
 * moves on to the page, so it never stays open behind the visitor.
 */
export function TopBar() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function closeOnLink(event: MouseEvent) {
    if (!(event.target instanceof Element) || !event.target.closest("a")) {
      return;
    }
    setOpen(false);
    buttonRef.current?.focus();
  }

  // When focus lands outside the menu and its button, including on the
  // name. Focus leaving the window, or a click on the menu's empty space,
  // keeps it open.
  function closeOnFocusAway(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget;
    if (!(next instanceof Node)) return;
    if (next === buttonRef.current || menuRef.current?.contains(next)) return;
    setOpen(false);
  }

  return (
    <header
      onBlur={closeOnFocusAway}
      className="fixed inset-x-0 top-0 z-40 border-b border-hairline bg-page lg:hidden"
    >
      <div className="px-6 sm:px-10">
        <div className="mx-auto flex h-top-bar max-w-cells items-center justify-between gap-6">
          <Link
            to="/"
            translate="no"
            className="font-heading text-small-heading font-semibold no-underline hover:underline active:underline"
          >
            {site.name}
          </Link>
          <button
            ref={buttonRef}
            type="button"
            className="small-button"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen((isOpen) => !isOpen)}
          >
            {frame.menuButton}
          </button>
        </div>
      </div>

      <div
        id="menu"
        ref={menuRef}
        hidden={!open}
        onClick={closeOnLink}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--spacing-top-bar))] overflow-y-auto overscroll-contain border-b border-hairline bg-page px-6 sm:px-10"
      >
        <div className="mx-auto flex max-w-cells flex-col gap-8 pt-6 pb-12">
          <SectionLinks className="text-section" />
          {/* A plain mail link whose text is the address: no copy button here. */}
          <ul
            aria-label={frame.contactLabel}
            className="flex flex-col gap-3 font-heading text-small"
          >
            <li>
              <a
                href={`mailto:${site.email}`}
                translate="no"
                className="inline-block wrap-anywhere"
              >
                {site.email}
              </a>
            </li>
            <li>
              <ResumeLink />
            </li>
            <li>
              <a href={site.links.github} translate="no">
                {frame.githubLabel}
              </a>
            </li>
            <li>
              <a href={site.links.linkedin} translate="no">
                {frame.linkedinLabel}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
