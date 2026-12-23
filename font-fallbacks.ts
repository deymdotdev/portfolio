import arial from "@capsizecss/metrics/arial";
import courierNew from "@capsizecss/metrics/courierNew";
import georgia from "@capsizecss/metrics/georgia";
import { fromFile } from "@capsizecss/unpack/fs";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

type Metrics = Awaited<ReturnType<typeof fromFile>>;

// Each web font, the file its fallback is measured against (the regular
// weight), and the local font that stands in for it while it loads.
const fonts = [
  {
    family: "Schibsted Grotesk",
    file: "./public/fonts/schibsted-grotesk-400.woff2",
    localFont: arial,
  },
  {
    family: "Newsreader",
    file: "./public/fonts/newsreader-400.woff2",
    localFont: georgia,
  },
  {
    family: "Geist Mono",
    file: "./public/fonts/geist-mono-400.woff2",
    localFont: courierNew,
  },
];

const virtualId = "virtual:font-fallbacks.css";
const resolvedId = "\0" + virtualId;

// CSS percentages, rounded to two decimals.
const percent = (value: number) => `${(value * 100).toFixed(2)}%`;

/** One @font-face that makes the local font take the web font's space. */
function fallbackFace(family: string, web: Metrics, localFont: Metrics) {
  // 1. Average letter width as a share of the em, for each font. Capsize
  //    weights the letters by how often they appear in English text.
  const webWidth = web.subsets.latin.xWidthAvg / web.unitsPerEm;
  const localWidth = localFont.subsets.latin.xWidthAvg / localFont.unitsPerEm;

  // 2. Scale the local font so its average letter is as wide as the web font's.
  //    Lines then break in the same places before and after the swap.
  const sizeAdjust = webWidth / localWidth;

  // 3. Line metrics as a share of the em, taken from the web font. They are
  //    divided by sizeAdjust because the browser applies the overrides to the
  //    already scaled font, and they must come out at the web font's values.
  const ascent = web.ascent / web.unitsPerEm / sizeAdjust;
  const descent = Math.abs(web.descent) / web.unitsPerEm / sizeAdjust;
  const lineGap = web.lineGap / web.unitsPerEm / sizeAdjust;

  // 4. The face is named "<family> Fallback" and points at the local font by
  //    its full name and its PostScript name (once, if they are the same).
  const src = [...new Set([localFont.fullName, localFont.postscriptName])]
    .map((name) => `local("${name}")`)
    .join(", ");
  return `@font-face {
  font-family: "${family} Fallback";
  src: ${src};
  size-adjust: ${percent(sizeAdjust)};
  ascent-override: ${percent(ascent)};
  descent-override: ${percent(descent)};
  line-gap-override: ${percent(lineGap)};
}`;
}

/**
 * Fallback faces sized to match the self-hosted fonts, computed from the font
 * files on every build, so the page doesn't jump when the fonts arrive.
 * Import `virtual:font-fallbacks.css` to use them.
 */
export function fontFallbacks(): Plugin {
  return {
    name: "font-fallbacks",
    resolveId: (id) => (id === virtualId ? resolvedId : undefined),
    async load(id) {
      if (id !== resolvedId) return;
      const faces = await Promise.all(
        fonts.map(async ({ family, file, localFont }) => {
          const path = fileURLToPath(new URL(file, import.meta.url));
          this.addWatchFile(path);
          return fallbackFace(family, await fromFile(path), localFont);
        }),
      );
      return faces.join("\n");
    },
  };
}
