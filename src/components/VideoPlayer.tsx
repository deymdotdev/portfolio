import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import type { CaseStudyVideo } from "../content/caseStudies";
import { caseStudyPage } from "../content/site";

/** A touch screen that is small one way or the other: a phone, also on its side. */
const phone = "(pointer: coarse) and ((width < 640px) or (height < 500px))";

/**
 * A project's video under a cover with a play button, and its text version
 * below. The page has no <video> until the visitor presses play, so nothing of
 * it loads before that, whatever the browser would fetch by itself.
 *
 * On phones it opens full screen, because its captions are part of the picture
 * and too small to read in the page. Nothing here locks the screen's direction.
 */
export function VideoPlayer({ video }: { video: CaseStudyVideo }) {
  const [isStarted, setIsStarted] = useState(false);
  const player = useRef<HTMLVideoElement>(null);

  function start(event: MouseEvent) {
    // At once, because a browser plays sound only in answer to the press itself.
    flushSync(() => setIsStarted(true));
    const element = player.current!;
    // The button is gone, so focus goes to the video. Its focus outline shows
    // only after a key press, which counts as a click with no mouse clicks.
    element.focus({ preventScroll: true, focusVisible: event.detail === 0 });
    // If the browser refuses either, the video's own controls are there.
    element.play().catch(() => undefined);
    // An iPhone may not have this, and needs none: without playsInline, it
    // opens a video full screen by itself.
    if (matchMedia(phone).matches) {
      element.requestFullscreen?.().catch(() => undefined);
    }
  }

  return (
    <>
      <div className="video-player">
        {isStarted ? (
          <video
            ref={player}
            src={video.file}
            poster={video.cover}
            aria-label={video.name}
            controls
            width={1920}
            height={1080}
          />
        ) : (
          <>
            {/* No alt text: the button over it says what the video is. */}
            <img
              loading="lazy"
              src={video.cover}
              alt=""
              width={1536}
              height={864}
            />
            <button
              type="button"
              className="video-cover"
              // The words on it come first, for a visitor who says them aloud.
              aria-label={`${caseStudyPage.playLabel} ${video.length}: ${video.name}`}
              onClick={start}
            >
              <span>
                <Triangle />
                {caseStudyPage.playLabel}{" "}
                <span className="font-mono text-data font-normal text-muted">
                  {video.length}
                </span>
              </span>
            </button>
          </>
        )}
      </div>

      <details className="text-version">
        <summary className="stand-alone-link">
          <span>
            {caseStudyPage.textVersionLabel}
            <OpenMark />
          </span>
        </summary>
        <ol role="list">
          {video.textVersion.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>{video.textVersion.sound}</p>
      </details>
    </>
  );
}

function Triangle() {
  return (
    <svg
      width="11"
      height="12"
      viewBox="0 0 11 12"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0.5 0 11 6 0.5 12z" />
    </svg>
  );
}

/** Points down, and up while the text is open. */
function OpenMark() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden="true"
      className="ml-2 inline align-[-0.1em]"
    >
      <path d="M1.5 4 6 8.5 10.5 4" />
    </svg>
  );
}
