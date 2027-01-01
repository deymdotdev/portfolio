import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync, inflateSync } from "node:zlib";

// Fails when a file in public/ holds metadata, which can give away a name, a
// place or file paths (AGENTS.md, Private sources), or is over its size limit.
// The repo is public, so run `npm run check:public` before each commit: a
// commit can't be taken back.
// It prints only the names of what it finds, never the values. A file it can't
// fully read fails too, so nothing passes unseen.
// To check another folder: node check-public-files.ts <folder>

const publicFolder = process.argv[2]
  ? resolve(process.argv[2])
  : fileURLToPath(new URL("./public", import.meta.url));

/* ---------- Size limits: ask the owner before raising one ---------- */

const KB = 1024;
const MB = 1024 * KB;
/**
 * The only folders a WebP or MP4 may be in, each with the limit it sets for one
 * file of a type.
 */
const mediaFolders = new Map<string, (type: string) => number>([
  ["screens", () => 150 * KB],
  // The video, then its cover. Ask the owner before raising the 8 MB.
  ["video", (type) => (type === ".mp4" ? 8 * MB : 150 * KB)],
  ["portrait", () => Infinity], // its files are added up instead, below
]);
/** For everything the portrait loads in one mode, together. */
const portraitLimit = 100 * KB;

/* ---------- What each file type needs ---------- */

/** Finds the metadata in a file, by name. Throws if it can't read all of it. */
type Reader = (file: Buffer) => string[];

const readers: Record<string, Reader> = {
  ".pdf": pdfMetadata,
  ".png": pngMetadata,
  ".webp": webpMetadata,
  ".mp4": mp4Metadata,
};
/** Allowed without a metadata check. Any type in neither list fails. */
const uncheckedTypes = [".woff2", ".txt", ".svg", ".ico", ".json"];

/**
 * Scripts, allowed one by one and by their full path in public/, because a
 * script isn't searched for metadata. Any other script fails.
 */
const uncheckedScripts = ["theme.js"];

/* ---------- Metadata that can be found as text ---------- */

/** Blocks that can sit among other data, in any kind of file. */
const embeddedPatterns: [field: string, pattern: RegExp][] = [
  ["XMP block", /<\?xpacket|<x:xmpmeta|<rdf:RDF/],
  ["EXIF block", /Exif\0\0/],
  ["IPTC block", /Photoshop 3\.0\0/],
  ["encoder note", /x26[45] [-(]|Lavc\d|Lavf\d|HandBrake/],
];

function embeddedMetadata(data: Buffer): string[] {
  return matches(embeddedPatterns, [data.toString("latin1")]);
}

function matches(patterns: [string, RegExp][], parts: string[]): string[] {
  return patterns
    .filter(([, pattern]) => parts.some((part) => pattern.test(part)))
    .map(([field]) => field);
}

/* ---------- PDF ---------- */

/** What each kind of metadata looks like in a PDF's text. */
const pdfPatterns: [field: string, pattern: RegExp][] = [
  ["document info", /\/Info\s*(<<|\d+\s+\d+\s+R)/],
  ["author", /\/Author\b/],
  ["creator", /\/Creator\b/],
  ["producer", /\/Producer\b/],
  ["creation date", /\/CreationDate\b/],
  ["modification date", /\/ModDate\b/],
  ["XMP block", /\/Metadata\b/],
  ["file ID", /\/ID\s*(\[|\d+\s+\d+\s+R)/],
  ...embeddedPatterns,
];

function pdfMetadata(file: Buffer): string[] {
  return matches(pdfPatterns, readablePdfParts(file).map(decodeNames));
}

/**
 * The file's text, then the text of each compressed stream, where metadata
 * can hide.
 */
function readablePdfParts(file: Buffer): string[] {
  const text = file.toString("latin1");
  if (!text.startsWith("%PDF-")) throw new Error("it isn't a PDF");
  if (/\/Encrypt\b/.test(text)) throw new Error("it is encrypted");

  const parts = [text];
  for (const { index, 0: keyword } of text.matchAll(
    /(?<!end)stream(\r\n|\n|\r)/g,
  )) {
    const start = index + keyword.length;
    const end = text.indexOf("endstream", start);
    const dictionary = decodeNames(
      text.slice(text.lastIndexOf("obj", index), index),
    );
    let data = file.subarray(start, end);
    for (const filter of pdfFilters(dictionary)) {
      if (filter === "DCTDecode") break; // a JPEG, searched as it is
      if (filter !== "FlateDecode") {
        throw new Error(`it has a stream packed with ${filter}`);
      }
      try {
        data = inflateSync(data);
      } catch {
        throw new Error("it has a compressed stream that doesn't open");
      }
    }
    parts.push(data.toString("latin1"));
  }
  return parts;
}

/** How a stream is packed. The first filter is the outermost one. */
function pdfFilters(dictionary: string): string[] {
  if (!/\/Filter\b/.test(dictionary)) return [];
  const list = dictionary.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/)?.[1];
  const filters = list?.match(/\/\w+/g)?.map((name) => name.slice(1));
  // A list may point to a filter written elsewhere in the file, as "3 0 R".
  if (!filters || /\d\s+R\b/.test(list!)) {
    throw new Error("it has a stream that doesn't say how it is packed");
  }
  // A predictor also scrambles the text. In an image or an index there is none.
  if (
    /\/Predictor\s+(?!1\b)/.test(dictionary) &&
    !/\/(Image|XRef)\b/.test(dictionary)
  ) {
    throw new Error("it has scrambled text");
  }
  return filters;
}

/** A PDF may write any letter of a name as "#" and its code: /#41uthor. */
function decodeNames(text: string): string {
  return text.replace(/#([0-9a-f]{2})/gi, (_, code: string) =>
    String.fromCharCode(parseInt(code, 16)),
  );
}

/* ---------- Files made of named blocks: PNG, WebP, MP4 and color profiles ---------- */

/** One named block of a file: a PNG or WebP "chunk", or an MP4 "box". */
interface Block {
  name: string;
  data: Buffer;
}

/** The bytes from `start` to `end`. Throws if the file stops before that. */
function slice(file: Buffer, start: number, end: number): Buffer {
  if (end < start || end > file.length) throw new Error("it is cut short");
  return file.subarray(start, end);
}

/** A four-letter name. Shown only if it is one, so data never gets printed. */
function nameAt(file: Buffer, start: number): string {
  const name = slice(file, start, start + 4).toString("latin1");
  return /^[\w ©-]{4}$/.test(name) ? name : "(unreadable)";
}

function unknownBlock(name: string): Error {
  return new Error(`it has a part this check doesn't know: ${name.trim()}`);
}

/* ---------- PNG ---------- */

/** Chunks that hold only the picture, its colors and its density. */
const pngPicture = new Set(
  "IHDR PLTE IDAT IEND tRNS cHRM gAMA sRGB cICP sBIT bKGD pHYs".split(" "),
);
const pngFields: Record<string, string> = {
  tEXt: "text",
  zTXt: "text",
  iTXt: "text",
  tIME: "time",
  eXIf: "EXIF block",
};

function pngMetadata(file: Buffer): string[] {
  if (file.toString("latin1", 0, 8) !== "\x89PNG\r\n\x1a\n") {
    throw new Error("it isn't a PNG");
  }
  const chunks: Block[] = [];
  for (let at = 8; at < file.length;) {
    const size = slice(file, at, at + 4).readUInt32BE();
    const data = slice(file, at + 8, at + 8 + size);
    chunks.push({ name: nameAt(file, at + 4), data });
    at += size + 12; // length, name and checksum are 4 bytes each
  }
  if (chunks.findIndex(({ name }) => name === "IEND") !== chunks.length - 1) {
    throw new Error("it doesn't stop where the picture ends");
  }
  return chunks.flatMap(({ name, data }) => {
    if (pngPicture.has(name)) return embeddedMetadata(data);
    if (name === "iCCP") return pngProfileMetadata(data);
    if (pngFields[name]) return [pngFields[name]];
    throw unknownBlock(name);
  });
}

/** In a PNG, a color profile is compressed, after a label and two more bytes. */
function pngProfileMetadata(data: Buffer): string[] {
  const label = data.toString("latin1", 0, data.indexOf(0));
  let profile: Buffer;
  try {
    profile = inflateSync(data.subarray(data.indexOf(0) + 2));
  } catch {
    throw new Error("it has a color profile that doesn't open");
  }
  // Most tools write a plain label here, and some repeat the description.
  const isPlain =
    /^icc( profile)?$/i.test(label) || standardProfiles.has(label);
  return [
    ...(isPlain ? [] : [unknownDescription]),
    ...profileMetadata(profile),
  ];
}

/* ---------- WebP ---------- */

const webpPicture = new Set(["VP8X", "VP8 ", "VP8L", "ALPH"]);
const webpFields: Record<string, string> = {
  EXIF: "EXIF block",
  "XMP ": "XMP block",
};

function webpMetadata(file: Buffer): string[] {
  if (
    file.toString("latin1", 0, 4) !== "RIFF" ||
    file.toString("latin1", 8, 12) !== "WEBP"
  ) {
    throw new Error("it isn't a WebP");
  }
  if (file.readUInt32LE(4) + 8 !== file.length) {
    throw new Error("its size isn't the size it states");
  }
  const chunks: Block[] = [];
  for (let at = 12; at < file.length;) {
    const size = slice(file, at + 4, at + 8).readUInt32LE();
    const data = slice(file, at + 8, at + 8 + size);
    chunks.push({ name: nameAt(file, at), data });
    at += 8 + size + (size % 2); // chunks start on even bytes
  }
  if (!chunks.some(({ name }) => name === "VP8 " || name === "VP8L")) {
    throw new Error("it has no picture");
  }
  return chunks.flatMap(({ name, data }) => {
    if (webpPicture.has(name)) return embeddedMetadata(data);
    if (name === "ICCP") return profileMetadata(data);
    if (webpFields[name]) return [webpFields[name]];
    throw unknownBlock(name);
  });
}

/* ---------- Color profiles ---------- */

/**
 * What a plain color profile holds. A screen's own profile can hold more, such
 * as its model and serial number.
 */
const plainProfileTags = new Set(
  (
    "desc cprt wtpt bkpt chad chrm lumi meas view vued tech cicp gamt " +
    "rXYZ gXYZ bXYZ rTRC gTRC bTRC kTRC A2B0 A2B1 A2B2 B2A0 B2A1 B2A2"
  ).split(" "),
);

/**
 * The descriptions of standard profiles. Any other fails, because a profile
 * made for one screen or by one person can be named after them.
 */
const standardProfiles = new Set([
  "sRGB",
  "sRGB built-in",
  "sRGB IEC61966-2.1",
  "sRGB IEC61966-2-1 black scaled",
  "sRGB2014",
  "Display P3",
  "Adobe RGB (1998)",
]);
const unknownDescription =
  "color profile with a description that isn't standard";

function profileMetadata(profile: Buffer): string[] {
  if (
    profile.length < 132 ||
    profile.readUInt32BE(0) !== profile.length ||
    profile.toString("latin1", 36, 40) !== "acsp"
  ) {
    throw new Error("it has a color profile this check can't read");
  }
  const count = profile.readUInt32BE(128);
  // A real profile has a few dozen at most.
  if (count > 200) throw new Error("its color profile has over 200 tags");
  const tags = Array.from({ length: count }, (_, i) => {
    const entry = 132 + i * 12;
    const start = slice(profile, entry + 4, entry + 8).readUInt32BE();
    const size = slice(profile, entry + 8, entry + 12).readUInt32BE();
    return {
      name: nameAt(profile, entry),
      data: slice(profile, start, start + size),
    };
  });
  const descriptions = tags
    .filter(({ name }) => name === "desc")
    .flatMap(({ data }) => profileTexts(data));
  const isStandard =
    descriptions.length > 0 &&
    descriptions.every((text) => standardProfiles.has(text));
  return [
    ...(isStandard ? [] : [unknownDescription]),
    ...tags
      .filter(({ name }) => !plainProfileTags.has(name))
      .map(({ name }) => `extra data in the color profile (${name})`),
  ];
}

/** Every text in a profile's description, which has an old and a new format. */
function profileTexts(data: Buffer): string[] {
  const format = data.toString("latin1", 0, 4);
  let texts: string[];
  if (format === "mluc") {
    // One text per language. Each record says how long it is and where.
    const count = slice(data, 8, 12).readUInt32BE();
    const recordSize = slice(data, 12, 16).readUInt32BE();
    if (count > 100 || recordSize !== 12) {
      throw new Error("its color profile has a description it can't read");
    }
    texts = Array.from({ length: count }, (_, i) => {
      const record = slice(data, 16 + i * 12, 28 + i * 12);
      const start = record.readUInt32BE(8);
      return utf16Text(slice(data, start, start + record.readUInt32BE(4)));
    });
  } else if (format === "desc") {
    // The same text up to three times: plain, Unicode and old Mac.
    const plainEnd = 12 + slice(data, 8, 12).readUInt32BE();
    const unicodeStart = plainEnd + 8;
    const unicodeEnd =
      unicodeStart + slice(data, plainEnd + 4, unicodeStart).readUInt32BE() * 2;
    texts = [
      slice(data, 12, plainEnd).toString("latin1"),
      utf16Text(slice(data, unicodeStart, unicodeEnd)),
      // After the Mac text's script code and length.
      data.toString("latin1", unicodeEnd + 3),
    ];
  } else {
    throw new Error("its color profile has a description it can't read");
  }
  return texts.map((text) => text.replaceAll("\0", "")).filter(Boolean);
}

function utf16Text(data: Buffer): string {
  if (data.length % 2) throw new Error("its color profile is cut short");
  return Buffer.from(data).swap16().toString("utf16le");
}

/* ---------- MP4 ---------- */

/** Boxes that only hold other boxes. */
const mp4Containers = new Set("moov trak edts mdia minf dinf stbl".split(" "));
/** The frames and the sound: where each piece is, how long it lasts and how to show it. */
const mp4Picture = new Set(
  (
    "ftyp vmhd smhd elst stts ctts cslg stss stsc stsz stco co64 sdtp sgpd sbgp " +
    "avcC hvcC av1C vpcC pasp btrt fiel mdat"
  ).split(" "),
);
const mp4Fields: Record<string, string> = {
  meta: "metadata block",
  uuid: "uuid block (XMP or a tool's own data)",
};
const mp4VideoFormats = new Set("avc1 hvc1 hev1 av01 vp09".split(" "));
const mp4SoundFormats = new Set(["mp4a"]);
/** The kinds of track allowed, each with the name FFmpeg gives it. */
const mp4TrackNames = new Map([
  ["vide", "VideoHandler"],
  ["soun", "SoundHandler"],
]);

function mp4Metadata(file: Buffer): string[] {
  const boxes = mp4Boxes(file);
  if (boxes[0]?.name !== "ftyp") throw new Error("it isn't an MP4");
  const kinds = mp4TrackKinds(boxes);
  if (!kinds.includes("vide") || !boxes.some(({ name }) => name === "mdat")) {
    throw new Error("it has no video");
  }
  if (kinds.filter((kind) => kind === "vide").length > 1) {
    throw new Error("it has more than one video track");
  }
  if (kinds.filter((kind) => kind === "soun").length > 1) {
    throw new Error("it has more than one audio track");
  }
  return boxes.flatMap(mp4BoxMetadata);
}

/** What each track says it holds, "vide" or "soun". Its formats have to match. */
function mp4TrackKinds(boxes: Block[]): string[] {
  return allMp4Boxes(boxes)
    .filter(({ name }) => name === "trak")
    .map((track) => {
      const inside = allMp4Boxes([track]);
      const kinds = inside.filter(({ name }) => name === "hdlr");
      if (kinds.length !== 1) {
        throw new Error("it has a track that doesn't say what it is");
      }
      const kind = mp4TrackKind(kinds[0].data);
      mp4TrackName(kind); // stops at a kind that isn't allowed
      const allowed = kind === "soun" ? mp4SoundFormats : mp4VideoFormats;
      const formats = inside
        .filter(({ name }) => name === "stsd")
        .flatMap(({ data }) => mp4Boxes(slice(data, 8, data.length)));
      if (
        formats.length === 0 ||
        !formats.every(({ name }) => allowed.has(name))
      ) {
        throw new Error("it has a track that isn't what it says");
      }
      return kind;
    });
}

/** These boxes and every box inside their containers. */
function allMp4Boxes(boxes: Block[]): Block[] {
  return boxes.flatMap((box) =>
    mp4Containers.has(box.name)
      ? [box, ...allMp4Boxes(mp4Boxes(box.data))]
      : [box],
  );
}

function mp4TrackKind(data: Buffer): string {
  return slice(data, 8, 12).toString("latin1");
}

function mp4Boxes(data: Buffer): Block[] {
  const boxes: Block[] = [];
  for (let at = 0; at < data.length;) {
    const name = nameAt(data, at + 4);
    let size = data.readUInt32BE(at);
    let header = 8;
    if (size === 0) size = data.length - at; // the box runs to the end
    if (size === 1) {
      size = Number(slice(data, at + 8, at + 16).readBigUInt64BE());
      header = 16;
    }
    boxes.push({ name, data: slice(data, at + header, at + size) });
    at += size;
  }
  return boxes;
}

function mp4BoxMetadata({ name, data }: Block): string[] {
  if (mp4Containers.has(name)) return mp4Boxes(data).flatMap(mp4BoxMetadata);
  if (mp4Picture.has(name)) return embeddedMetadata(data);
  if (mp4Fields[name]) return [mp4Fields[name]];

  switch (name) {
    case "free":
    case "skip":
      if (data.some((byte) => byte !== 0)) {
        throw new Error("it has data in its padding");
      }
      return [];
    case "mvhd":
    case "tkhd":
    case "mdhd": {
      // Two dates, created and changed. Version 1 stores them in 8 bytes each.
      const dates = slice(data, 4, data[0] === 1 ? 20 : 12);
      return dates.some((byte) => byte !== 0) ? ["creation date"] : [];
    }
    case "udta":
      // FFmpeg writes a list of tags even when there are none.
      return mp4Boxes(data).every(isEmptyTagList)
        ? []
        : ["user data (title, encoder, location)"];
    case "hdlr":
      return mp4TrackMetadata(data);
    case "dref":
      // Each entry is empty when the frames are in this file, or else holds
      // the address of another one.
      return mp4Boxes(slice(data, 8, data.length)).some(
        (entry) => entry.data.length > 4,
      )
        ? ["address of another file"]
        : [];
    case "stsd":
      return mp4Boxes(slice(data, 8, data.length)).flatMap(mp4FormatMetadata);
    case "colr":
      return /^(prof|rICC)/.test(data.toString("latin1", 0, 4))
        ? profileMetadata(data.subarray(4))
        : [];
    default:
      throw unknownBlock(name);
  }
}

function isEmptyTagList({ name, data }: Block): boolean {
  if (name !== "meta") return false;
  return mp4Boxes(slice(data, 4, data.length)).every((box) =>
    box.name === "hdlr"
      ? box.data.toString("latin1").replaceAll("\0", "") === "mdirappl"
      : box.name === "ilst" && box.data.length === 0,
  );
}

/** The name FFmpeg gives this kind of track. */
function mp4TrackName(kind: string): string {
  const name = mp4TrackNames.get(kind);
  // A phone's extra tracks hold locations.
  if (!name) throw new Error("it has a track that isn't video or audio");
  return name;
}

/** A track's own name, unless it is the standard one. It can be the source file's. */
function mp4TrackMetadata(data: Buffer): string[] {
  const standardName = mp4TrackName(mp4TrackKind(data));
  const name = data.toString("latin1", 24).replaceAll("\0", "");
  return name === "" || name === standardName ? [] : ["track name"];
}

/** How the frames are packed: 78 bytes, with an encoder's name in them, then boxes. */
function mp4FormatMetadata({ name, data }: Block): string[] {
  if (mp4SoundFormats.has(name)) return mp4SoundFormatMetadata(data);
  if (!mp4VideoFormats.has(name)) throw unknownBlock(name);
  const encoder = slice(data, 42, 74);
  return [
    ...(encoder.some((byte) => byte !== 0) ? ["encoder name"] : []),
    ...mp4Boxes(slice(data, 78, data.length)).flatMap(mp4BoxMetadata),
  ];
}

/** How the sound is packed: 28 bytes, with the encoder's maker in them, then boxes. */
function mp4SoundFormatMetadata(data: Buffer): string[] {
  const maker = slice(data, 8, 16);
  return [
    ...(maker.some((byte) => byte !== 0) ? ["encoder name"] : []),
    ...mp4Boxes(slice(data, 28, data.length)).flatMap((box) => {
      if (box.name !== "esds") return mp4BoxMetadata(box);
      checkSoundSetup(slice(box.data, 4, box.data.length));
      return embeddedMetadata(box.data);
    }),
  ];
}

/**
 * The parts of an audio track's setup, by their number. Each starts with
 * `fixed` bytes of numbers. Then come the parts in it, or at most `most` bytes:
 * enough for the settings, too few for a name or a place.
 */
const soundSetupParts = new Map([
  [3, { fixed: 3, most: null }],
  [4, { fixed: 13, most: null }],
  [5, { fixed: 0, most: 8 }],
  [6, { fixed: 1, most: 0 }],
]);

/** Throws if an audio track's setup can hold more than its settings. */
function checkSoundSetup(data: Buffer) {
  for (let at = 0; at < data.length;) {
    const kind = data[at++];
    // The size, 7 bits to a byte. The top bit says that another byte follows.
    let size = 0;
    let byte: number;
    do {
      byte = slice(data, at, ++at)[0];
      size = size * 128 + (byte & 127);
    } while (byte & 128);
    const part = soundSetupParts.get(kind);
    const content = slice(data, at, at + size);
    const rest = part && slice(content, part.fixed, size);
    if (
      !rest ||
      (part.most !== null && rest.length > part.most) ||
      (kind === 3 && content[2] !== 0) // says that an address follows
    ) {
      throw new Error("its audio track has a setup this check doesn't know");
    }
    if (part.most === null) checkSoundSetup(rest);
    at += size;
  }
}

/* ---------- The check ---------- */

/** What is wrong with one file, or nothing. `path` starts inside public/. */
function problemsWith(path: string, file: Buffer): string[] {
  const type = extname(path).toLowerCase();
  const folder = path.includes("/") ? path.split("/")[0] : "";
  const problems: string[] = [];

  if (readers[type]) {
    try {
      const found = [...new Set(readers[type](file))];
      if (found.length > 0) problems.push(`has metadata: ${found.join(", ")}`);
    } catch (error) {
      problems.push(`can't be checked: ${(error as Error).message}`);
    }
  } else if (
    !uncheckedTypes.includes(type) &&
    !uncheckedScripts.includes(path)
  ) {
    problems.push("is of a type that isn't allowed in public/");
  }

  if ([".webp", ".mp4"].includes(type) && !mediaFolders.has(folder)) {
    problems.push(`belongs in one of: ${[...mediaFolders.keys()].join(", ")}`);
  }

  const limit = mediaFolders.get(folder)?.(type) ?? Infinity;
  if (file.length > limit) {
    problems.push(`is ${size(file.length)}, over its limit of ${size(limit)}`);
  }
  return problems;
}

/** What the portrait loads in one mode: that mode's files, and the shared ones. */
function portraitSize(mode: "light" | "dark", files: Map<string, Buffer>) {
  const other = mode === "light" ? "dark" : "light";
  let total = 0;
  for (const [path, file] of files) {
    if (!path.startsWith("portrait/")) continue;
    const name = basename(path).toLowerCase();
    if (name.includes(other) && !name.includes(mode)) continue;
    // The site sends JSON compressed. Gzip is the larger of the two ways.
    total += name.endsWith(".json") ? gzipSync(file).length : file.length;
  }
  return total;
}

function size(bytes: number): string {
  const [amount, unit] = bytes >= MB ? [bytes / MB, "MB"] : [bytes / KB, "KB"];
  // Rounded up, so a file just over a limit never reads as equal to it.
  return `${Math.ceil(amount * 100) / 100} ${unit}`;
}

function fail(message: string) {
  console.error(`✘ ${message}`);
  process.exitCode = 1;
}

const files = new Map<string, Buffer>();
const entries = readdirSync(publicFolder, {
  recursive: true,
  withFileTypes: true,
})
  .filter((entry) => !entry.isDirectory())
  .map((entry) => ({
    path: join(entry.parentPath, entry.name)
      .slice(publicFolder.length + 1)
      .replaceAll("\\", "/"),
    isFile: entry.isFile(),
  }))
  .sort((a, b) => (a.path < b.path ? -1 : 1));

for (const { path, isFile } of entries) {
  if (!isFile) {
    fail(`public/${path} can't be checked: it is a link, not a file`);
    continue;
  }
  const file = readFileSync(join(publicFolder, path));
  files.set(path, file);
  const problems = problemsWith(path, file);
  for (const problem of problems) fail(`public/${path} ${problem}`);
  if (problems.length > 0) continue;
  const checked = extname(path).toLowerCase() in readers;
  console.log(
    `✓ public/${path} ${checked ? "has no metadata" : "is allowed without a metadata check"}`,
  );
}

for (const mode of ["light", "dark"] as const) {
  const total = portraitSize(mode, files);
  if (total > portraitLimit) {
    fail(
      `public/portrait/ loads ${size(total)} in ${mode} mode, over its limit of ${size(portraitLimit)}`,
    );
  }
}
