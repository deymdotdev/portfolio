import type { MouseEventHandler, ReactNode } from "react";
import { Link } from "react-router";

/** What opens a picture: a link to a page, or a button that opens it here. */
export type PictureCover = {
  /** The visible words, in the picture's middle. */
  label: string;
  /**
   * What it opens. Screen readers hear it after the label, so the name makes
   * sense on its own, as in a list of links, and starts with the visible words.
   */
  about: string;
} & (
  | { to: string; onOpen?: never }
  | { onOpen: MouseEventHandler<HTMLButtonElement>; to?: never }
);

/**
 * The one format for a picture in a PictureRow: 16:9 with a thin outline, then
 * a title and one grey line. In dark mode the picture is a little dimmed.
 *
 * With a cover, the whole item is one link or button, but its label, its
 * accent lines and its focus frame keep to the picture.
 */
export function PictureItem({
  picture,
  title,
  line,
  cover,
}: {
  picture: ReactNode;
  title: ReactNode;
  line: string;
  cover?: PictureCover;
}) {
  return (
    <div className="picture-item">
      <div className="picture-frame">{picture}</div>
      <div className="picture-text">
        {title}
        <p className="text-muted">{line}</p>
      </div>
      {cover && <Cover {...cover} />}
    </div>
  );
}

function Cover({ label, about, to, onOpen }: PictureCover) {
  const shared = {
    "aria-label": `${label}: ${about}`,
    className: "picture-cover",
    children: <span>{label}</span>,
  };
  return to !== undefined ? (
    <Link to={to} {...shared} />
  ) : (
    <button type="button" aria-haspopup="dialog" onClick={onOpen} {...shared} />
  );
}
