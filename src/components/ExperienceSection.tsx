import type { ReactNode } from "react";
import { certificates } from "../content/certificates";
import { education, jobs, sinceGraduating } from "../content/experience";
import { experienceSection, site } from "../content/site";
import { CertificateCard } from "./CertificateCard";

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
          <ul role="list" className="flex flex-col gap-8">
            {jobs.map(({ role, company, dates, line }) => (
              <li key={company}>
                <Entry title={role} place={company} dates={dates}>
                  {line}
                </Entry>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[65ch]">{sinceGraduating}</p>
        </Group>

        <Group heading={experienceSection.educationHeading}>
          <Entry
            title={education.degree}
            place={education.school}
            dates={String(education.year)}
          >
            {education.honor}
          </Entry>
        </Group>

        <div>
          <h3>{experienceSection.certificatesHeading}</h3>
          <ul role="list" className="mt-4 grid gap-4 sm:grid-cols-3">
            {certificates.map((certificate) => (
              <li key={certificate.name}>
                <CertificateCard certificate={certificate} />
              </li>
            ))}
          </ul>
          <p className="mt-6 font-heading text-small">
            <a href={site.links.credly}>{experienceSection.credlyLinkLabel}</a>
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

/** A job or a degree: title, then place and dates on one line, then a line of text. */
function Entry({
  title,
  place,
  dates,
  children,
}: {
  title: string;
  place: string;
  dates: string;
  children: ReactNode;
}) {
  return (
    <>
      <h4>{title}</h4>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 font-heading text-small text-muted">
        <span translate="no">{place}</span>
        <span className="font-mono text-data">{dates}</span>
      </p>
      <p className="mt-2 max-w-[65ch]">{children}</p>
    </>
  );
}
