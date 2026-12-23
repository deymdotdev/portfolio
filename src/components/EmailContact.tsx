import { useEffect, useRef, useState } from "react";
import { emailContact, site } from "../content/site";

type CopyResult = "idle" | "copied" | "failed";

/** How long "Copied" stays before the line goes quiet again. */
const copiedMessageMs = 4000;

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
  const [result, setResult] = useState<CopyResult>("idle");
  // Counts clicks. The message is keyed by it, so each result is a new node
  // in the status region and screen readers announce it again, even when it
  // matches the last one.
  const [attempt, setAttempt] = useState(0);
  const addressRef = useRef<HTMLAnchorElement>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copy() {
    window.clearTimeout(resetTimer.current);
    setAttempt((count) => count + 1);
    setResult("idle");
    try {
      // Missing in old browsers and on insecure pages: treated as a failure.
      await navigator.clipboard.writeText(site.email);
      setResult("copied");
      resetTimer.current = window.setTimeout(
        () => setResult("idle"),
        copiedMessageMs,
      );
    } catch {
      selectAddress(addressRef.current);
      setResult("failed");
    }
  }

  return (
    <p
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${variants[variant]}`}
    >
      {/* The address and its button stay together, 0.5rem apart, so the
          button's box never overlaps the link. */}
      <span className="inline-flex min-w-0 items-center gap-2">
        <a
          ref={addressRef}
          href={`mailto:${site.email}`}
          translate="no"
          className="wrap-anywhere"
        >
          {site.email}
        </a>
        <button
          type="button"
          className="copy-button"
          aria-label={emailContact.copyLabel}
          onClick={copy}
        >
          {result === "copied" ? <CheckIcon /> : <CopyIcon />}
          {/* While "Copied" shows, the label says so too. Its name stays
              "Copy address": the status region announces the result. */}
          <span className="copy-label" aria-hidden="true">
            {result === "copied" ? emailContact.copied : emailContact.copyLabel}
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
      <rect x="5.5" y="5.5" width="8" height="8" rx="1" />
      <path d="M10.5 5.5v-3a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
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

/** Leaves the address selected, so the visitor can copy it by hand. */
function selectAddress(element: HTMLElement | null) {
  const selection = window.getSelection();
  if (!element || !selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}
