import { chromium, type Page } from "@playwright/test";
import { create, type Font } from "fontkitten";
import { readFileSync, writeFileSync } from "node:fs";
import { site } from "./src/content/site.ts";

// Makes the images the site shows outside its own pages, in public/:
//   favicon.svg           "MG" as outlined paths, ink on paper in every mode
//   favicon.ico           32px fallback, the same tile
//   apple-touch-icon.png  180px, ink on paper
//   link-preview.png      1200×630 link preview card, ink on paper
// Not part of the build or `npm run check`: run `npm run make:head-images`
// after changing the fonts, the colors, or the name or role in site.ts,
// then review the images like any other visual change.

// The site's --color-ink and --color-page, from src/index.css.
const ink = "#1C1A18";
const paper = "#F4F2EE";

const fontFile = (name: string) =>
  readFileSync(new URL(`./public/fonts/${name}.woff2`, import.meta.url));
const publicFile = (name: string) =>
  new URL(`./public/${name}`, import.meta.url);

/** "MG" as one SVG path, drawn on a square of `side` font units. */
interface Monogram {
  d: string;
  side: number;
}

/** "MG" in Schibsted Grotesk 600, outlined. */
function outlineMonogram(): Monogram {
  const font = create(fontFile("schibsted-grotesk-600")) as Font;
  const [m, g] = font.glyphsForString("MG");
  if (!m || !g || m.name === ".notdef" || g.name === ".notdef") {
    throw new Error("Schibsted Grotesk 600 has no M or G glyph");
  }

  // The headings' tracking (-0.02em), so the pair reads like the site's h1.
  const gX = m.advanceWidth - 0.02 * font.unitsPerEm;
  // Font units point up; SVG units point down. Flip, then measure.
  const flip = (path: typeof m.path, x: number) =>
    path.transform(1, 0, 0, -1, x, 0);
  const shapes = [flip(m.path, 0), flip(g.path, gX)];

  const boxes = shapes.map((shape) => shape.bbox);
  const minX = Math.min(...boxes.map((b) => b.minX));
  const maxX = Math.max(...boxes.map((b) => b.maxX));
  const minY = Math.min(...boxes.map((b) => b.minY));
  const maxY = Math.max(...boxes.map((b) => b.maxY));

  // A square with a small margin, the letters centred in it.
  const width = maxX - minX;
  const side = Math.ceil(width * 1.08);
  const left = minX - (side - width) / 2;
  const top = (minY + maxY) / 2 - side / 2;

  const d = shapes
    .map((shape) => shape.translate(-left, -top).toSVG())
    .join("")
    // Whole font units are precise enough and keep the file small.
    .replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n))));
  return { d, side };
}

/**
 * The monogram, ink on a square paper tile, as an SVG document. No
 * color-scheme switch: Safari ignores one in a favicon, which left ink
 * letters on dark tabs. `margin` is extra room around the letters, as a
 * share of the side. `size` sets the width and height: without them,
 * Firefox draws only part of the tile.
 */
function tileSvg({ d, side }: Monogram, margin = 0, size?: number) {
  const pad = side * margin;
  const full = side + 2 * pad;
  const drawnSize = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${full} ${full}"${drawnSize}>
<rect x="${-pad}" y="${-pad}" width="${full}" height="${full}" fill="${paper}"/>
<path fill="${ink}" d="${d}"/>
</svg>
`;
}

/**
 * A screenshot of the monogram, ink on a paper square. `margin` is extra room
 * around it, as a share of the side: iOS rounds the touch icon's corners.
 */
async function renderIcon(
  page: Page,
  monogram: Monogram,
  size: number,
  margin = 0,
) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block}</style>${tileSvg(monogram, margin, size)}`,
  );
  return page.screenshot({ type: "png" });
}

/** An .ico file holding one PNG image, which every current browser reads. */
function icoFromPng(png: Buffer, size: number) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(1, 4); // one image
  header.writeUInt8(size, 6); // width
  header.writeUInt8(size, 7); // height
  header.writeUInt8(0, 8); // no palette
  header.writeUInt8(0, 9); // reserved
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14); // image size
  header.writeUInt32LE(22, 18); // image offset, right after this header
  return Buffer.concat([header, png]);
}

/**
 * The link preview card. The fonts are loaded before the screenshot, and a
 * font that fails to load stops the script, so the card is never set in a
 * fallback font.
 */
async function renderLinkPreview(page: Page) {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!doctype html>
<style>
  html, body { margin: 0; }
  body {
    width: 1200px; height: 630px; box-sizing: border-box;
    background: ${paper}; color: ${ink};
    /* A 12-column grid with 96px margins. The words start at column 4,
       so a square crop from the centre (as some chat apps show) keeps them. */
    display: grid; grid-template-columns: repeat(12, 1fr); column-gap: 32px;
    padding: 96px; align-content: end;
  }
  .words { grid-column: 4 / -1; padding-bottom: 32px; }
  h1 {
    margin: 0; font: 600 96px/1.1 "Schibsted Grotesk", "Not Loaded";
    letter-spacing: -0.02em;
  }
  p { margin: 20px 0 0; font: 400 44px/1.3 "Newsreader", "Not Loaded"; }
</style>
<div class="words"><h1></h1><p></p></div>`);

  await page.evaluate(
    async ({ fonts, name, role }) => {
      for (const { family, weight, base64 } of fonts) {
        const face = new FontFace(
          family,
          `url(data:font/woff2;base64,${base64})`,
          {
            weight,
          },
        );
        document.fonts.add(await face.load());
      }
      document.querySelector("h1")!.textContent = name;
      document.querySelector("p")!.textContent = role;
      await document.fonts.ready;
    },
    {
      fonts: [
        {
          family: "Schibsted Grotesk",
          weight: "600",
          file: "schibsted-grotesk-600",
        },
        { family: "Newsreader", weight: "400", file: "newsreader-400" },
      ].map(({ file, ...face }) => ({
        ...face,
        base64: fontFile(file).toString("base64"),
      })),
      name: site.name,
      role: site.role,
    },
  );

  const unloaded = await page.evaluate(() =>
    ["600 96px 'Schibsted Grotesk'", "400 44px Newsreader"].filter(
      (font) => !document.fonts.check(font),
    ),
  );
  if (unloaded.length > 0) {
    throw new Error(`Fonts not loaded: ${unloaded.join(", ")}`);
  }
  return page.screenshot({ type: "png" });
}

const monogram = outlineMonogram();
writeFileSync(publicFile("favicon.svg"), tileSvg(monogram, 0, 32));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  writeFileSync(
    publicFile("favicon.ico"),
    icoFromPng(await renderIcon(page, monogram, 32), 32),
  );
  writeFileSync(
    publicFile("apple-touch-icon.png"),
    await renderIcon(page, monogram, 180, 0.15),
  );
  writeFileSync(publicFile("link-preview.png"), await renderLinkPreview(page));
} finally {
  await browser.close();
}

console.log(
  "Wrote favicon.svg, favicon.ico, apple-touch-icon.png and link-preview.png in public/",
);
