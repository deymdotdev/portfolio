import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type SyntheticEvent,
} from "react";
import type { CaseStudyScreen } from "../content/caseStudies";
import { screenViewer } from "../content/site";
import { SquareButton } from "./SquareButton";

/**
 * One screen, large, over the page. It is open for as long as it is rendered.
 * Previous, Next and the left and right arrow keys go through all the screens
 * and wrap round. Escape, Close or a click beside the picture closes it, and
 * keyboard focus goes back to the picture that opened it.
 */
export function ScreenViewer({
  screens,
  index,
  opener,
  onMove,
  onClose,
}: {
  screens: CaseStudyScreen[];
  /** The place in `screens` of the one that shows. */
  index: number;
  /** The control that opened the viewer. */
  opener: HTMLElement;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const { title, line, alt, files } = screens[index];

  function move(step: -1 | 1) {
    onMove((index + step + screens.length) % screens.length);
  }

  useLayoutEffect(() => {
    const element = dialog.current!;
    const root = document.documentElement;
    const hasScrollbarRoom = window.innerWidth > root.clientWidth;
    root.toggleAttribute("data-scrollbar-room", hasScrollbarRoom);
    element.showModal();
    closeButton.current!.focus();
    return () => {
      element.close();
      root.removeAttribute("data-scrollbar-room");
      // Not left to the browser: Safari doesn't focus a button on a click, so
      // it has nothing to go back to.
      opener.focus({ preventScroll: true });
    };
  }, [opener]);

  // On the window: a click on the picture takes focus off the buttons, and the
  // keys still have to work.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // With Alt or Cmd, these keys are the browser's Back and Forward.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  function onCancel(event: SyntheticEvent) {
    event.preventDefault();
    onClose();
  }
  /**
   * The browser can also close it without asking first. The event arrives a
   * moment late, so check: in development React closes and reopens it at once.
   */
  function onClosed() {
    if (dialog.current && !dialog.current.open) onClose();
  }
  // Both the press and the click: selecting the words with the mouse can end
  // beside them, and then the click counts as beside too.
  const isPressedBeside = useRef(false);
  function onClick({ target }: MouseEvent) {
    if (isPressedBeside.current && isBeside(target)) onClose();
  }

  return (
    <dialog
      ref={dialog}
      className="screen-viewer"
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClose={onClosed}
      onPointerDown={({ target }) => {
        isPressedBeside.current = isBeside(target);
      }}
      onClick={onClick}
    >
      <header>
        {/* Read out as the visitor goes on to another screen. */}
        <div className="viewer-words" aria-live="polite" aria-atomic="true">
          <div>
            <p id={titleId}>{title}</p>
            <p className="text-muted">{line}</p>
          </div>
          <p className="font-mono text-data text-muted">
            {screenViewer.count(index + 1, screens.length)}
          </p>
        </div>
        <div className="viewer-buttons">
          <SquareButton
            label={screenViewer.previousLabel}
            icon="back"
            onClick={() => move(-1)}
          />
          <SquareButton
            label={screenViewer.nextLabel}
            icon="on"
            onClick={() => move(1)}
          />
          <SquareButton
            ref={closeButton}
            label={screenViewer.closeLabel}
            icon="close"
            onClick={onClose}
          />
        </div>
      </header>
      {/* The key: a new picture each time, or the last one would stay under the
          new title until the new one has loaded. */}
      <picture key={files.wide}>
        <source
          media="(width < 40rem)"
          srcSet={files.phone}
          width={780}
          height={1688}
        />
        {/* "lazy", and before src: React makes the <img> before it is in the
            <picture>. Safari would start on the wide version at once, and
            load both on a phone. */}
        <img
          loading="lazy"
          src={files.wide}
          alt={alt}
          width={2560}
          height={1440}
        />
      </picture>
    </dialog>
  );
}

/** Not on the picture, a button or the words. */
function isBeside(target: EventTarget) {
  return !(target as Element).closest("img, button, p");
}
