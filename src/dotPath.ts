/** A dot in the site's dotted icons: a filled circle, as part of an SVG path. */
export function dotPath(x: number, y: number, radius: number) {
  const [size, across] = [radius.toFixed(2), (2 * radius).toFixed(2)];
  return `M${(x - radius).toFixed(2)} ${y}a${size} ${size} 0 1 0 ${across} 0a${size} ${size} 0 1 0 -${across} 0`;
}
