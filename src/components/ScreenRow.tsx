import type { CaseStudyScreen } from "../content/caseStudies";
import { caseStudyPage } from "../content/site";
import { PictureItem } from "./PictureItem";
import { NextFrames, PictureRow } from "./PictureRow";

/** One row of a case study's screens, small, each with its title and one line. */
export function ScreenRow({
  name,
  screens,
}: {
  /** For screen readers. */
  name: string;
  screens: CaseStudyScreen[];
}) {
  return (
    <PictureRow label={name} arrowLabels={caseStudyPage.arrowLabels}>
      {screens.map(({ title, line, alt, files }) => (
        <li key={title}>
          <PictureItem
            // `loading` comes before `src`: some browsers start on `src` at once.
            picture={
              <img
                loading="lazy"
                src={files.small}
                alt={alt}
                width={720}
                height={405}
              />
            }
            title={<p>{title}</p>}
            line={line}
          />
        </li>
      ))}
      <NextFrames />
    </PictureRow>
  );
}
