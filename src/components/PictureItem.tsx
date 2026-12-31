import type { ReactNode } from "react";

/**
 * The one format for a picture in a PictureRow: 16:9 with a thin outline, then
 * a title and one grey line.
 *
 * `cover` is the link that opens it, with the class picture-cover and its
 * label in a <span>. It lies over all of the item, so the whole item is one
 * link, but its label, its accent lines and its focus frame keep to the picture.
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
  cover?: ReactNode;
}) {
  return (
    <div className="picture-item">
      <div className="picture-frame">{picture}</div>
      <div className="picture-text">
        {title}
        <p className="text-muted">{line}</p>
      </div>
      {cover}
    </div>
  );
}
