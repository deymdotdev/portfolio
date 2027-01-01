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
import { useMediaQuery } from "../useMediaQuery";
import { screenSizes, ScreenTrack } from "./ScreenTrack";
import { SquareButton } from "./SquareButton";

/** The layout below 640px, or more with large text. The same limit as max-sm. */
const narrow = "(width < 40rem)";
/** Any touch screen, also one on a laptop with a mouse. */
const touchScreen = "(any-pointer: coarse)";
/**
 * A phone: a finger is the main way to point. In px, because a tablet with
 * large text is still wide enough for the buttons.
 */
const phone = "(width < 640px) and (pointer: coarse)";

/**
 * One screen, large, over the page. It is open for as long as it is rendered.
 * Previous, Next and the left and right arrow keys go through all the screens
 * and stop at the first and the last, and so does a swipe on a touch screen. On
 * phones the two buttons are there for screen readers only. Escape, Close or a click beside
 * the picture closes it, and focus goes back to the picture that opened it.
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
  const canSwipe = useMediaQuery(touchScreen);
  const hasButtons = !useMediaQuery(phone);
  const version = useMediaQuery(narrow) ? "phone" : "wide";
  const titleId = useId();
  const { title, line, alt, files } = screens[index];

  // For aria-disabled, as on the rows' arrows: a button that turns disabled
  // while it has keyboard focus would lose the visitor's place.
  const isFirst = index === 0;
  const isLast = index === screens.length - 1;
  function move(step: -1 | 1) {
    if (screens[index + step]) onMove(index + step);
  }

  // Whether the visitor used the keyboard last. The browser's own answer isn't
  // enough: Safari shows the focus frame when a script moves focus after a tap.
  const isKeyboardUsed = useRef(opener.matches(":focus-visible"));

  useLayoutEffect(() => {
    const element = dialog.current!;
    const root = document.documentElement;
    const hasScrollbarRoom = window.innerWidth > root.clientWidth;
    root.toggleAttribute("data-scrollbar-room", hasScrollbarRoom);
    element.showModal();
    // The viewer itself, and not its first button: no focus frame until Tab.
    element.focus();
    return () => {
      if (!isKeyboardUsed.current) hideFocusFrame(opener);
      element.close();
      root.removeAttribute("data-scrollbar-room");
      // Not left to the browser: Safari doesn't focus a button on a click, so
      // it has nothing to go back to.
      opener.focus({
        preventScroll: true,
        focusVisible: isKeyboardUsed.current,
      });
    };
  }, [opener]);

  // On the window: a click on the picture can take focus off the viewer, and
  // the keys still have to work.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (["Alt", "Control", "Meta", "Shift"].includes(event.key)) return;
    isKeyboardUsed.current = true;
    // With Alt or Cmd, these keys are the browser's Back and Forward.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault(); // or the phones' track would scroll as well
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => onKeyDown(event);
    const onPointer = () => {
      isKeyboardUsed.current = false;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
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
      tabIndex={-1} // so that a script can focus it in every browser
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClose={onClosed}
      onPointerDown={({ target }) => {
        isPressedBeside.current = isBeside(target);
      }}
      onClick={onClick}
    >
      <header data-buttons={hasButtons || undefined}>
        {/* Read out as the visitor goes on to another screen. */}
        <div className="viewer-words" aria-live="polite" aria-atomic="true">
          <p id={titleId}>{title}</p>
          <p className="text-muted">{line}</p>
          <p className="font-mono text-data text-muted">
            {screenViewer.count(index + 1, screens.length)}
          </p>
        </div>
        <div className="viewer-buttons">
          {hasButtons ? (
            <>
              <SquareButton
                label={screenViewer.previousLabel}
                icon="back"
                aria-disabled={isFirst}
                onClick={() => move(-1)}
              />
              <SquareButton
                label={screenViewer.nextLabel}
                icon="on"
                aria-disabled={isLast}
                onClick={() => move(1)}
              />
            </>
          ) : (
            // Not stops for Tab: nobody would see where focus is.
            <div className="sr-only">
              <button
                type="button"
                tabIndex={-1}
                aria-disabled={isFirst}
                onClick={() => move(-1)}
              >
                {screenViewer.previousLabel}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-disabled={isLast}
                onClick={() => move(1)}
              >
                {screenViewer.nextLabel}
              </button>
            </div>
          )}
          <SquareButton
            label={screenViewer.closeLabel}
            icon="close"
            onClick={onClose}
          />
        </div>
      </header>
      {canSwipe ? (
        <ScreenTrack
          screens={screens}
          index={index}
          version={version}
          onMove={onMove}
        />
      ) : (
        // The key: a new picture each time, or the last one would stay under
        // the new title until the new one has loaded.
        <div className="screen-slot">
          <img
            key={files[version]}
            src={files[version]}
            alt={alt}
            {...screenSizes[version]}
          />
        </div>
      )}
    </dialog>
  );
}

/** Not on the picture, a button or the words. */
function isBeside(target: EventTarget) {
  return !(target as Element).closest("img, button, p");
}

/** Until focus moves on, this control looks as if it had none. */
function hideFocusFrame(control: HTMLElement) {
  control.dataset.quietFocus = "";
  function onBlur() {
    // The whole window lost focus, not the control.
    if (document.activeElement === control) return;
    delete control.dataset.quietFocus;
    control.removeEventListener("blur", onBlur);
  }
  control.addEventListener("blur", onBlur);
}
