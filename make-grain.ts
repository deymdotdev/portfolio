import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

// Makes public/grain.png, the temporary grain's noise tile (see the Grain
// block in src/index.css). The noise is the prototype's SVG filter, drawn once
// here, so the site ships a plain image: no SVG filter and no data URL, and
// the content security policy stays strict.
// Not part of the build or `npm run check`: run `npm run make:grain` only to
// change the tile, then review it like any other visual change.

/** The tile's size in CSS pixels, as in the prototype. */
const tileSize = 240;
/** Drawn at 2× and shown at 240px, so it stays sharp on phones. */
const scale = 2;
/**
 * Gray levels kept. Fewer levels make a smaller file: 8 keep the noise's
 * contrast within about 3% of the live filter's, where 4 would make it
 * about 20% harsher.
 */
const levels = 8;

// The prototype's grain filter (portfolio-prototype, commit 072de8f,
// src/index.css), unchanged.
const noiseSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tileSize}" height="${tileSize}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.4" intercept="-0.7"/><feFuncG type="linear" slope="2.4" intercept="-0.7"/><feFuncB type="linear" slope="2.4" intercept="-0.7"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

/** The noise as one gray value (0–255) per pixel, row by row. */
async function renderNoise(): Promise<number[]> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: tileSize, height: tileSize },
      deviceScaleFactor: scale,
    });
    await page.setContent(
      `<style>html,body{margin:0}svg{display:block}</style>${noiseSvg}`,
    );
    const screenshot = await page.screenshot({ type: "png" });
    // The browser decodes its own screenshot. The noise is gray, so the red
    // channel holds the value.
    return await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      return Array.from(data.filter((_, i) => i % 4 === 0));
    }, screenshot.toString("base64"));
  } finally {
    await browser.close();
  }
}

/** A grayscale PNG with 4 bits per pixel: two pixels in each byte. */
function grayPng4(values: number[], side: number) {
  const chunk = (type: string, data: Buffer) => {
    const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(typeAndData));
    return Buffer.concat([length, typeAndData, crc]);
  };

  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0); // width
  header.writeUInt32BE(side, 4); // height
  header.writeUInt8(4, 8); // bits per pixel
  header.writeUInt8(0, 9); // grayscale
  // Bytes 10–12 stay 0: deflate compression, standard filters, no interlace.

  const rowBytes = side / 2;
  const rows = Buffer.alloc(side * (1 + rowBytes)); // each row starts with filter 0
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x += 2) {
      const left = values[y * side + x]!;
      const right = values[y * side + x + 1]!;
      rows[y * (1 + rowBytes) + 1 + x / 2] = (left << 4) | right;
    }
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const side = tileSize * scale;
const noise = await renderNoise();
if (noise.length !== side * side) {
  throw new Error(`Expected ${side * side} pixels, got ${noise.length}`);
}
// Round each value to the nearest kept level, then spread the levels over
// the 4-bit range (0–15).
const step = 255 / (levels - 1);
const quantized = noise.map((value) =>
  Math.round((Math.round(value / step) * 15) / (levels - 1)),
);
const png = grayPng4(quantized, side);
writeFileSync(new URL("./public/grain.png", import.meta.url), png);
console.log(`public/grain.png: ${side}×${side}px, ${png.length} bytes`);
