import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

// Fails when a PDF in public/ still has metadata, which can hold a name or
// file paths (AGENTS.md, Private sources). The repo is public, so run
// `npm run check:pdfs` before committing a PDF: a commit can't be taken back.
// It prints only the names of the fields it finds, never their values.

const publicFolder = fileURLToPath(new URL("./public", import.meta.url));

/** What each kind of metadata looks like in a PDF's text. */
const metadata: [field: string, pattern: RegExp][] = [
  ["document info", /\/Info\s*(<<|\d+\s+\d+\s+R)/],
  ["author", /\/Author\b/],
  ["creator", /\/Creator\b/],
  ["producer", /\/Producer\b/],
  ["creation date", /\/CreationDate\b/],
  ["modification date", /\/ModDate\b/],
  ["XMP block", /\/Metadata\b|<\?xpacket|<x:xmpmeta|<rdf:RDF/],
  ["file ID", /\/ID\s*(\[|\d+\s+\d+\s+R)/],
];

/**
 * The file's text, then the text of each compressed stream, where metadata
 * can hide. Throws on a PDF it can't fully read, so nothing passes unseen.
 */
function readableParts(file: Buffer): string[] {
  const text = file.toString("latin1");
  if (/\/Encrypt\b/.test(text)) throw new Error("it is encrypted");

  const parts = [text];
  for (const { index, 0: keyword } of text.matchAll(/(?<!end)stream\r?\n/g)) {
    const start = index + keyword.length;
    const end = text.indexOf("endstream", start);
    const dictionary = decodeNames(
      text.slice(text.lastIndexOf(" obj", index), index),
    );
    // The first filter is the outermost one, so it is undone first.
    const filter = dictionary.match(/\/Filter\s*\[?\s*\/(\w+)/)?.[1];
    if (!filter || filter === "DCTDecode") continue; // plain text, or a JPEG
    if (filter !== "FlateDecode") {
      throw new Error(`it has a stream packed with ${filter}`);
    }
    try {
      const inflated = inflateSync(file.subarray(start, end));
      parts.push(inflated.toString("latin1"));
    } catch {
      throw new Error("it has a compressed stream that doesn't open");
    }
  }
  return parts;
}

/** A PDF may write any letter of a name as "#" and its code: /#41uthor. */
function decodeNames(text: string): string {
  return text.replace(/#([0-9a-f]{2})/gi, (_, code: string) =>
    String.fromCharCode(parseInt(code, 16)),
  );
}

const pdfs = readdirSync(publicFolder, { recursive: true, encoding: "utf8" })
  .filter((name) => name.toLowerCase().endsWith(".pdf"))
  .sort();

for (const name of pdfs) {
  let problem: string | undefined;
  try {
    const parts = readableParts(readFileSync(`${publicFolder}/${name}`)).map(
      decodeNames,
    );
    const found = metadata
      .filter(([, pattern]) => parts.some((part) => pattern.test(part)))
      .map(([field]) => field);
    if (found.length > 0) problem = `has metadata: ${found.join(", ")}`;
  } catch (error) {
    problem = `can't be checked: ${(error as Error).message}`;
  }

  if (problem) {
    console.error(`✘ public/${name} ${problem}`);
    process.exitCode = 1;
  } else {
    console.log(`✓ public/${name} has no metadata`);
  }
}
