import type { Page } from "@playwright/test";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The pixels of a screenshot, as red, green, blue and alpha from 0 to 255. */
export async function pixels(page: Page, clip: Box, scale?: "css") {
  const image = await page.screenshot({ clip, scale });
  const { width, height, text } = await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const { width, height } = bitmap;
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    // As text, because a list of millions of numbers is slow to hand over.
    const reader = new FileReader();
    reader.readAsDataURL(new Blob([data]));
    await new Promise((resolve) => (reader.onload = resolve));
    const text = (reader.result as string).split(",")[1];
    return { width, height, text };
  }, image.toString("base64"));
  return { width, height, data: Buffer.from(text, "base64") };
}
