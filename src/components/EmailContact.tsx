import { emailContact, site } from "../content/site";
import { useCopyAddress } from "../useCopyAddress";

const variants = {
  /** Takes the font of where it sits, as on the 404 page. */
  plain: "",
  /** Small sans, like the rest of the sidebar's contact block. */
  sidebar: "font-heading text-small",
  /** The footer's lead line: the address at role size. */
  footer: "text-role",
} as const;

/**
 * The email address as visible text and a mail link, with a copy button.
 * One behavior everywhere; `variant` only changes the look for each location.
 */
export function EmailContact({ variant }: { variant: keyof typeof variants }) {
  const { result, attempt, addressRef, copy } =
    useCopyAddress<HTMLAnchorElement>();
  const copyLabel =
    result === "copied" ? emailContact.copied : emailContact.copyLabel;

  return (
    <p
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${variants[variant]}`}
    >
      {/* The address and its button stay together, 0.5rem apart, so the
          button's box never overlaps the link. The lines are tall enough that,
          when the address wraps, the second line's accent block doesn't cover
          the first line's letters. */}
      <span className="inline-flex min-w-0 items-center gap-2 leading-[1.6]">
        <a
          ref={addressRef}
          href={`mailto:${site.email}`}
          translate="no"
          className={`stand-alone-link wrap-anywhere ${variant === "sidebar" ? "no-underline" : ""}`}
        >
          <span>{site.email}</span>
        </a>
        <button
          type="button"
          className="copy-button"
          aria-label={copyLabel}
          onClick={copy}
        >
          {result === "copied" ? <CheckIcon /> : <CopyIcon />}
          {/* The button's name is always the word on its label, so voice
              control finds it. The status region announces the result. */}
          <span className="copy-label" aria-hidden="true">
            {copyLabel}
          </span>
        </button>
      </span>
      <span role="status" className="font-heading text-small text-muted">
        {result !== "idle" && (
          <span key={attempt}>
            {result === "copied"
              ? emailContact.copied
              : emailContact.copyFailed}
          </span>
        )}
      </span>
    </p>
  );
}

/** Two overlapping sheets, drawn on a 16px grid. */
function CopyIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden="true"
    >
      <rect x="5.5" y="5.5" width="8" height="8" />
      <path d="M10.5 5.5v-4h-8v8h3" />
    </svg>
  );
}

/** The confirmation that the copy worked, in the icon's place. */
function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden="true"
    >
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}
