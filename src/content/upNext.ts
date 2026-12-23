/**
 * A project that is only planned: one line, with no image, status or link.
 * It is never shown as a project card. When work starts, it moves to
 * projects.ts with the status "Building".
 */
export interface UpNextLine {
  title: string;
  line: string;
}

/** Shown after the project cards, in this order. */
export const upNext: UpNextLine[] = [
  {
    title: "Photography site",
    line: "A home for my own photos, to present and organize them",
  },
  {
    title: "Diagram learning tool",
    line: "A way to learn through diagrams and analogies, which is how I learn best",
  },
];
