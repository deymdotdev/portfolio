import { emailContact, site } from "../content/site";
import { useCopyAddress } from "../useCopyAddress";

/**
 * Under the hero's buttons, after a click on "Email me": an offer to copy the
 * address, for a visitor with no mail app. A browser can't tell whether one
 * opened. CSS shows it only with a mouse or trackpad.
 *
 * It is always on the page, and empty until `shown`: screen readers announce
 * words that arrive in a status region, not a region that arrives with them.
 */
export function EmailHint({ shown }: { shown: boolean }) {
  const { result, attempt, addressRef, copy } =
    useCopyAddress<HTMLSpanElement>();

  return (
    <div className={shown ? "email-hint" : undefined}>
      <p role="status">
        {shown && (
          <>
            {emailContact.hintQuestion}{" "}
            {/* Its name stays the same while "Copied" shows, as on the copy
                button: the status region below announces the result. */}
            <button
              type="button"
              aria-label={emailContact.hintCopyLabel}
              onClick={copy}
            >
              <span>
                {result === "copied"
                  ? emailContact.copied
                  : emailContact.hintCopyLabel}
              </span>
            </button>
          </>
        )}
      </p>
      <p role="status">
        {result === "copied" && (
          <span key={attempt} className="sr-only">
            {emailContact.copied}
          </span>
        )}
        {/* The hero shows no address, so it comes with the message. */}
        {result === "failed" && (
          <span key={attempt} className="mt-1 block leading-[1.45]">
            {emailContact.copyFailed}{" "}
            <span
              ref={addressRef}
              translate="no"
              className="wrap-anywhere text-ink"
            >
              {site.email}
            </span>
          </span>
        )}
      </p>
    </div>
  );
}
