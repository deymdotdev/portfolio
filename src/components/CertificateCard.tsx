import { useId } from "react";
import type { Certificate } from "../content/certificates";
import { experienceSection } from "../content/site";

/**
 * One certificate, as text: name, issuer, year, and a Verify link only when
 * the certificate has its own badge.
 */
export function CertificateCard({ certificate }: { certificate: Certificate }) {
  const { name, issuer, year, badgeUrl } = certificate;
  const headingId = useId();
  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col rounded-[2px] bg-card p-4"
    >
      <h4
        id={headingId}
        className="font-heading text-small-heading font-semibold text-balance"
        translate="no"
      >
        {name}
      </h4>
      <p className="font-heading text-small text-muted" translate="no">
        {issuer}
      </p>
      {/* Pinned to the foot, so the years line up across the row. */}
      <div className="mt-auto flex items-baseline justify-between gap-4 pt-6">
        {/* The mono year sits in a small-text line like the link's, so it keeps
            the same height on a card with no link. */}
        <p className="font-heading text-small">
          <span className="font-mono text-data">{year}</span>
        </p>
        {badgeUrl && (
          <p className="font-heading text-small">
            {/* The certificate is in the link's name, so each Verify link
                makes sense on its own in a screen reader's list of links. */}
            <a
              href={badgeUrl}
              aria-label={`${experienceSection.verifyLabel}: ${name}`}
            >
              {experienceSection.verifyLabel}
            </a>
          </p>
        )}
      </div>
    </article>
  );
}
