import type { ReactNode } from "react";
import { certificates } from "../content/certificates";
import { education, jobs, sinceGraduating } from "../content/experience";
import { experienceSection, site } from "../content/site";
import { CertificateCard } from "./CertificateCard";
import { ResumeLink } from "./ResumeLink";

/**
 * Past jobs, education and certificates. From 640px each group's heading
 * sits in the left column and its entries start where the project cards'
 * text starts. The certificate cards take the full width.
 */
export function ExperienceSection() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="mt-24"
    >
      <h2 id="experience-heading">{experienceSection.heading}</h2>

      <div className="mt-8 flex flex-col gap-12">
        <Group heading={experienceSection.workHeading}>
          {/* role="list": Safari stops announcing a list once its markers are
              removed, and Tailwind removes them. */}
          <ul role="list" className="flex flex-col gap-6">
            {jobs.map(({ role, company, dates }) => (
              <li key={company}>
                <Entry title={role} place={company} dates={dates} />
              </li>
            ))}
          </ul>
          <p className="mt-6 font-heading text-small">
            <ResumeLink
              label={experienceSection.resumeLinkLabel}
              className="stand-alone-link"
            />
          </p>
          <p className="mt-8 max-w-[65ch]">{sinceGraduating}</p>
        </Group>

        <Group heading={experienceSection.educationHeading}>
          <Entry
            title={education.degree}
            place={education.school}
            dates={String(education.year)}
          />
        </Group>

        <div>
          <h3>{experienceSection.certificatesHeading}</h3>
          {/* grid-cols-1 lets the cards get narrower than their longest word,
              for large browser text on a narrow phone. */}
          <ul
            role="list"
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {certificates.map((certificate) => (
              <li key={certificate.name}>
                <CertificateCard certificate={certificate} />
              </li>
            ))}
          </ul>
          <p className="mt-6 font-heading text-small">
            <a href={site.links.credly} className="stand-alone-link">
              <span>{experienceSection.credlyLinkLabel}</span>
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

function Group({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <div className="sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <h3>{heading}</h3>
      <div className="mt-4 sm:mt-0 sm:px-6">{children}</div>
    </div>
  );
}

/** A job or a degree: title, then place and dates on one line. */
function Entry({
  title,
  place,
  dates,
}: {
  title: string;
  place: string;
  dates: string;
}) {
  return (
    <>
      <h4>{title}</h4>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 font-heading text-small text-muted">
        <span translate="no">{place}</span>
        <span className="font-mono text-data">{dates}</span>
      </p>
    </>
  );
}
