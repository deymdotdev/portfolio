import type { CaseStudyScreen } from "../content/caseStudies";
import { caseStudyPage } from "../content/site";
import { PictureItem } from "./PictureItem";
import { NextFrames, PictureRow } from "./PictureRow";

/** One row of a case study's screens, small, each with its title and one line. A click opens one large. */
export function ScreenRow({
  name,
  screens,
  onOpen,
}: {
  /** For screen readers. */
  name: string;
  screens: CaseStudyScreen[];
  /** `opener` is the control the visitor used. */
  onOpen: (screen: CaseStudyScreen, opener: HTMLElement) => void;
}) {
  return (
    <PictureRow label={name} arrowLabels={caseStudyPage.arrowLabels(name)}>
      {screens.map((screen) => (
        <li key={screen.title}>
          <PictureItem
            // `loading` comes before `src`: some browsers start on `src` at once.
            picture={
              <img
                loading="lazy"
                src={screen.files.small}
                alt={screen.alt}
                width={720}
                height={405}
              />
            }
            title={<p>{screen.title}</p>}
            line={screen.line}
            cover={{
              label: caseStudyPage.screenLabel,
              about: screen.title,
              onOpen: (event) => onOpen(screen, event.currentTarget),
            }}
          />
        </li>
      ))}
      <NextFrames />
    </PictureRow>
  );
}
