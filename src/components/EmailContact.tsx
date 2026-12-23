import { useEffect, useRef, useState } from "react";
import { emailContact, site } from "../content/site";

type CopyResult = "idle" | "copied" | "failed";

/** How long "Copied" stays before the line goes quiet again. */
const copiedMessageMs = 4000;

const variants = {
  /** Under the hero's actions: small sans text. */
  hero: "font-heading text-small",
  /** Takes the font of where it sits, for later locations. */
  plain: "",
} as const;

/**
 * The email address as visible text and a mail link, with a copy button.
 * One behavior everywhere; `variant` only changes the look for each location.
 */
export function EmailContact({ variant }: { variant: keyof typeof variants }) {
  const [result, setResult] = useState<CopyResult>("idle");
  const addressRef = useRef<HTMLAnchorElement>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copy() {
    window.clearTimeout(resetTimer.current);
    // Empty the status first, so a second success is announced again.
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
      <a ref={addressRef} href={`mailto:${site.email}`} translate="no">
        {site.email}
      </a>
      <button type="button" className="small-button" onClick={copy}>
        {emailContact.copyLabel}
      </button>
      <span role="status" className="text-muted">
        {result === "copied" && emailContact.copied}
        {result === "failed" && emailContact.copyFailed}
      </span>
    </p>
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
