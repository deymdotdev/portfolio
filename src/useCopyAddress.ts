import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { site } from "./content/site";

type CopyResult = "idle" | "copied" | "failed";

/** How long "Copied" stays before the words go quiet again. */
const copiedMessageMs = 4000;

/**
 * Copies the email address, and says how it went. When the browser refuses, the
 * element with `addressRef` is selected, so the visitor can copy it by hand.
 * It may appear only with that result.
 */
export function useCopyAddress<Address extends HTMLElement>() {
  const [result, setResult] = useState<CopyResult>("idle");
  // Counts clicks. Key the message by it, so each result is a new node in the
  // status region and screen readers announce it again, even when it matches
  // the last one.
  const [attempt, setAttempt] = useState(0);
  const addressRef = useRef<Address>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  // Before the message shows, which says that the address is selected.
  useLayoutEffect(() => {
    if (result === "failed") selectAddress(addressRef.current);
  }, [result, attempt]);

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
      setResult("failed");
    }
  }

  return { result, attempt, addressRef, copy };
}

function selectAddress(element: HTMLElement | null) {
  const selection = window.getSelection();
  if (!element || !selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}
