import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

// Tests check-public-files.ts: npm run check:public-cases. Each case is a small
// public/ folder that the check must pass or fail, for the reason it names.
// Every file is made up here. media.json holds a picture of a colored square as
// a WebP and a PNG, and a video of one, recorded by Chromium. The folders are
// made outside the repo and removed afterwards.

const checker = fileURLToPath(
  new URL("../check-public-files.ts", import.meta.url),
);
const media = JSON.parse(
  readFileSync(new URL("./media.json", import.meta.url), "utf8"),
) as Record<"webp" | "png" | "mp4", string>;
const [webp, png, fragmented] = [media.webp, media.png, media.mp4].map((text) =>
  Buffer.from(text, "base64"),
);
/** Stands for a private detail. The check must find it and never print it. */
const SECRET = "Atlantis-Secret-Name";
const KB = 1024;

/** Text stands for its own bytes, one for each letter. */
type Part = string | Buffer;
interface VideoOptions {
  time?: number;
  name?: string;
  encoder?: string;
  udta?: Part;
  handler?: string;
  pad?: Buffer;
  url?: Buffer;
  data?: Buffer;
  extra?: Part;
  colr?: Part;
  config?: string;
}
interface SoundOptions {
  kind?: string;
  time?: number;
  name?: string;
  vendor?: Part;
  flags?: string;
  setup?: string;
  sl?: string;
  more?: Part;
  format?: string;
  url?: Buffer;
}

const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
const le32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const cat = (...p: Part[]) =>
  Buffer.concat(
    p.map((x) => (typeof x === "string" ? Buffer.from(x, "latin1") : x)),
  );

// WebP
const riff = (id: string, data: Buffer) =>
  cat(id, le32(data.length), data, data.length % 2 ? "\0" : "");
const rewrap = (body: Buffer) =>
  cat("RIFF", le32(body.length + 4), "WEBP", body);
const webpWith = (...extra: Part[]) => rewrap(cat(webp.subarray(12), ...extra));
// EXIF whose GPS block holds a made-up place in the sea.
const gps = cat(
  "MM\0*",
  u32(8),
  "\0\x01",
  "\x88\x25\0\x04",
  u32(1),
  u32(26),
  u32(0),
  "\0\x02",
  "\0\x01\0\x02",
  u32(2),
  "N\0\0\0",
  "\0\x02\0\x05",
  u32(3),
  u32(56),
  u32(0),
  u32(1),
  u32(1),
  u32(2),
  u32(1),
  u32(3),
  u32(1),
  SECRET,
);
const paddedWebp = (size: number) => {
  // grows the last picture chunk to an exact size
  const chunks: [id: string, data: Buffer][] = [];
  let p = 12;
  while (p < webp.length) {
    const n = webp.readUInt32LE(p + 4);
    chunks.push([
      webp.toString("latin1", p, p + 4),
      webp.subarray(p + 8, p + 8 + n),
    ]);
    p += 8 + n + (n % 2);
  }
  const last = chunks.pop()!;
  const rest = cat(...chunks.map(([i, d]) => riff(i, d)));
  return rewrap(
    cat(
      rest,
      riff(
        last[0],
        cat(last[1], randomBytes(size - 12 - rest.length - 8 - last[1].length)),
      ),
    ),
  );
};
// PNG
const chunk = (id: string, data: Buffer) =>
  cat(u32(data.length), id, data, u32(crc32(cat(id, data))));
const pngWith = (...extra: Part[]) =>
  cat(png.subarray(0, 33), ...extra, png.subarray(33));
const iccp = (profile: Buffer) =>
  chunk("iCCP", cat("icc\0\0", deflateSync(profile)));
const profileIn = () => {
  const i = webp.indexOf("ICCP");
  return Buffer.from(webp.subarray(i + 8, i + 8 + webp.readUInt32LE(i + 4)));
};
const badProfile = () => {
  const p = profileIn();
  p.write("mmod", 132, "latin1");
  return p;
};
const utf16 = (text: string) => Buffer.from(text, "utf16le").swap16();
/** A description as newer profiles store it: one text per language. */
const mluc = (...texts: string[]) => {
  let at = 16 + texts.length * 12;
  const records = texts.map((t) => {
    const r = cat("enUS", u32(t.length * 2), u32(at));
    at += t.length * 2;
    return r;
  });
  return cat(
    "mluc",
    u32(0),
    u32(texts.length),
    u32(12),
    ...records,
    ...texts.map(utf16),
  );
};
/** The same as older profiles store it: plain, Unicode and Mac text. */
const oldDesc = (plain: string, unicode = "", mac = "") =>
  cat(
    "desc",
    u32(0),
    u32(plain.length + 1),
    plain,
    "\0",
    u32(0),
    u32(unicode.length),
    utf16(unicode),
    "\0\0",
    Buffer.from([mac.length]),
    mac.padEnd(67, "\0"),
  );
/** The real profile, with another description. */
const profileSaying = (description: Buffer) => {
  const p = cat(profileIn(), description);
  const entry = p.indexOf("desc", 132);
  p.writeUInt32BE(p.length - description.length, entry + 4);
  p.writeUInt32BE(description.length, entry + 8);
  p.writeUInt32BE(p.length, 0);
  return p;
};
const webpProfile = (profile: Buffer) => {
  const n = webp.readUInt32LE(webp.indexOf("ICCP") + 4);
  const at = webp.indexOf("ICCP");
  return rewrap(
    cat(
      webp.subarray(12, at),
      riff("ICCP", profile),
      webp.subarray(at + 8 + n + (n % 2)),
    ),
  );
};
const profileWithTags = (count: number, last: string) => {
  // a standard description, more plain tags, then one more
  const name = mluc("sRGB");
  const at = 132 + count * 12;
  const p = cat(
    profileIn().subarray(0, 128),
    u32(count),
    "desc",
    u32(at),
    u32(name.length),
    ...Array.from({ length: count - 1 }, (_, i) =>
      cat(i === count - 2 ? last : "wtpt", u32(0), u32(0)),
    ),
    name,
  );
  p.writeUInt32BE(p.length, 0);
  return p;
};
// MP4, in the layout FFmpeg writes with +faststart
const box = (id: string, ...d: Part[]) => {
  const b = cat(...d);
  return cat(u32(b.length + 8), id, b);
};
const zero = (n: number) => Buffer.alloc(n);
function mp4({
  time = 0,
  name = "VideoHandler",
  encoder = "",
  udta = "",
  handler = "vide",
  pad = zero(0),
  url = box("url ", u32(1)),
  data = randomBytes(5000),
  extra = "",
  colr = "",
  config = "",
}: VideoOptions = {}) {
  const entry = box(
    "avc1",
    zero(24),
    "\x01\x40\0\xb4",
    zero(14),
    Buffer.from([encoder.length]),
    encoder.padEnd(31, "\0"),
    "\0\x18\xff\xff",
    box("avcC", "\x01\x42\xe0\x1e", config),
    box("pasp", u32(1), u32(1)),
    colr,
    box("btrt", zero(12)),
  );
  const stbl = box(
    "stbl",
    box("stsd", u32(0), u32(1), entry),
    box("stts", zero(8)),
    box("stss", zero(8)),
    box("ctts", zero(8)),
    box("stsc", zero(8)),
    box("stsz", zero(12)),
    box("stco", zero(8)),
  );
  const mdia = box(
    "mdia",
    box("mdhd", u32(0), u32(time), u32(time), zero(12)),
    box("hdlr", zero(8), handler, zero(12), name, "\0"),
    box(
      "minf",
      box("vmhd", zero(12)),
      box("dinf", box("dref", u32(0), u32(1), url)),
      stbl,
    ),
  );
  const trak = box(
    "trak",
    box("tkhd", u32(3), u32(time), u32(time), zero(72)),
    box("edts", box("elst", zero(8))),
    mdia,
  );
  return cat(
    box("ftyp", "isom", u32(512), "isomiso2avc1mp41"),
    box(
      "moov",
      box("mvhd", u32(0), u32(time), u32(time), zero(88)),
      trak,
      udta,
    ),
    box("free", pad),
    box("mdat", data),
    extra,
  );
}
// The audio track FFmpeg writes beside the video, which goes into mp4({ udta }).
const part = (tag: number, ...d: Part[]) => {
  const b = cat(...d);
  return cat(Buffer.from([tag, 0x80, 0x80, 0x80, b.length]), b);
};
const sound = ({
  kind = "soun",
  time = 0,
  name = "SoundHandler",
  vendor = zero(8),
  flags = "\0",
  setup = "\x11\x90\x56\xe5\0",
  sl = "\x02",
  more = "",
  format = "mp4a",
  url = box("url ", u32(1)),
}: SoundOptions = {}) => {
  const esds = box(
    "esds",
    u32(0),
    part(
      3,
      "\0\x02",
      flags,
      part(4, "\x40\x15", zero(11), part(5, setup)),
      part(6, sl),
      more,
    ),
  );
  const entry = box(
    format,
    zero(6),
    "\0\x01",
    vendor,
    "\0\x02\0\x10",
    zero(4),
    "\xbb\x80\0\0",
    esds,
    box("btrt", zero(12)),
  );
  const stbl = box(
    "stbl",
    box("stsd", u32(0), u32(1), entry),
    box("stts", zero(8)),
    box("stsc", zero(8)),
    box("stsz", zero(12)),
    box("stco", zero(8)),
    box("sgpd", "\x01\0\0\0roll", u32(2), u32(1), "\xff\xff"),
    box("sbgp", zero(4), "roll", u32(1), u32(1), u32(1)),
  );
  return box(
    "trak",
    box("tkhd", u32(3), u32(time), u32(time), zero(72)),
    box("edts", box("elst", zero(8))),
    box(
      "mdia",
      box("mdhd", u32(0), u32(time), u32(time), zero(12)),
      box("hdlr", zero(8), kind, zero(12), name, "\0"),
      box(
        "minf",
        box("smhd", zero(8)),
        box("dinf", box("dref", u32(0), u32(1), url)),
        stbl,
      ),
    ),
  );
};
/** The same track with empty padding in place of one of its boxes. */
const without = (name: string, track: Buffer) => {
  const copy = Buffer.from(track);
  const at = copy.indexOf(name);
  copy.write("free", at, "latin1");
  copy.fill(0, at + 4, at - 4 + copy.readUInt32BE(at - 4));
  return copy;
};
const withSound = (options?: SoundOptions) => ({
  "video/v.mp4": mp4({ udta: sound(options) }),
});
const encoderTag = box(
  "udta",
  box(
    "meta",
    u32(0),
    box("hdlr", zero(8), "mdir", "appl", zero(9)),
    box(
      "ilst",
      box("\xa9too", box("data", u32(1), u32(0), "Lavf61.7.100 " + SECRET)),
    ),
  ),
);
const emptyTags = (name: Part = zero(9), list: Part = "") =>
  box(
    "udta",
    box(
      "meta",
      u32(0),
      box("hdlr", zero(8), "mdir", "appl", name),
      box("ilst", list),
    ),
  );
// PDF
const stream = (dict: string, data: Part, before = "2 0 obj\n", eol = "\n") =>
  cat(
    before,
    `<<${dict}>>stream${eol}`,
    data,
    "\nendstream\nendobj\n",
  ).toString("latin1");
const hidden = `<</Author(${SECRET})>>`;
const hex = Buffer.from(hidden).toString("hex") + ">";
const pdf = (info: string) =>
  `%PDF-1.4\n1 0 obj\n<</Type/Catalog>>\nendobj\n${info}trailer\n<</Root 1 0 R>>\n%%EOF\n`;

const ok = 0;
const bad = 1;
/** Stands for a link to another file. */
const link = Symbol("link");
type Case = [
  title: string,
  exit: typeof ok | typeof bad,
  files: Record<string, Part | typeof link>,
  /** What the check has to say. */
  says?: RegExp,
];
const cases: Case[] = [
  [
    "clean files everywhere",
    ok,
    {
      "a.png": png,
      "a.pdf": pdf(""),
      "screens/a.webp": webp,
      "screens/sub/b.webp": webp,
      "video/v.mp4": mp4(),
      "video/cover.webp": webp,
      "f.woff2": "x",
      "l.txt": "x",
      "i.svg": "x",
      "i.ico": "x",
      "portrait/lines.json": "{}",
    },
  ],
  [
    "photo with a location",
    bad,
    { "screens/a.webp": webpWith(riff("EXIF", gps)) },
    /EXIF/,
  ],
  [
    "PDF with metadata",
    bad,
    { "a.pdf": pdf(`2 0 obj\n<</Author(${SECRET})/Producer(x)>>\nendobj\n`) },
    /author, producer/,
  ],
  [
    "video with metadata",
    bad,
    { "video/v.mp4": mp4({ udta: encoderTag }) },
    /user data/,
  ],
  [
    "screen over its limit",
    bad,
    { "screens/a.webp": paddedWebp(150 * KB + 2) },
    /150 KB/,
  ],
  ["unlisted type", bad, { "photo.jpg": "x" }, /type/],
  [
    "screen exactly at its limit",
    ok,
    { "screens/a.webp": paddedWebp(150 * KB) },
  ],
  [
    "webp XMP",
    bad,
    { "screens/a.webp": webpWith(riff("XMP ", Buffer.from(SECRET))) },
    /XMP/,
  ],
  [
    "webp unknown chunk",
    bad,
    { "screens/a.webp": webpWith(riff("ABCD", Buffer.from(SECRET))) },
    /ABCD/,
  ],
  [
    "webp extra data after end",
    bad,
    { "screens/a.webp": cat(webp, SECRET) },
    /can't be checked/,
  ],
  [
    "webp cut short",
    bad,
    { "screens/a.webp": webp.subarray(0, webp.length - 40) },
    /can't be checked/,
  ],
  ["webp that is a PNG", bad, { "screens/a.webp": png }, /can't be checked/],
  [
    "webp profile with a device tag",
    bad,
    {
      "screens/a.webp": Buffer.from(
        webp.toString("latin1").replace("rXYZ", "mmod"),
        "latin1",
      ),
    },
    /extra data in the color profile \(mmod\)/,
  ],
  [
    "png text, time, exif",
    bad,
    {
      "a.png": pngWith(
        chunk("tEXt", Buffer.from("Author\0" + SECRET)),
        chunk("tIME", zero(7)),
        chunk("eXIf", gps),
      ),
    },
    /text.*time.*EXIF/,
  ],
  ["png plain profile", ok, { "a.png": pngWith(iccp(profileIn())) }],
  [
    "png device profile",
    bad,
    { "a.png": pngWith(iccp(badProfile())) },
    /extra data in the color profile \(mmod\)/,
  ],
  [
    "png extra data after end",
    bad,
    { "a.png": cat(png, SECRET) },
    /can't be checked/,
  ],
  [
    "png cut short",
    bad,
    { "a.png": png.subarray(0, png.length - 12) },
    /can't be checked/,
  ],
  ["empty png", bad, { "a.png": "" }, /can't be checked/],
  [
    "png in capitals with exif",
    bad,
    { "A.PNG": pngWith(chunk("eXIf", gps)) },
    /EXIF/,
  ],
  ["mp4 date", bad, { "video/v.mp4": mp4({ time: 3900000000 }) }, /date/],
  [
    "mp4 track name",
    bad,
    { "video/v.mp4": mp4({ name: "/home/" + SECRET }) },
    /track name/,
  ],
  [
    "mp4 encoder name",
    bad,
    { "video/v.mp4": mp4({ encoder: "Lavc61 libx264" }) },
    /encoder/,
  ],
  [
    "mp4 x264 note in the frames",
    bad,
    {
      "video/v.mp4": mp4({
        data: cat(randomBytes(50), "x264 - core 164 r3108", randomBytes(50)),
      }),
    },
    /encoder/,
  ],
  [
    "mp4 uuid",
    bad,
    { "video/v.mp4": mp4({ extra: box("uuid", zero(16), SECRET) }) },
    /uuid/,
  ],
  [
    "mp4 data in padding",
    bad,
    { "video/v.mp4": mp4({ pad: Buffer.from(SECRET) }) },
    /can't be checked|padding/,
  ],
  [
    "mp4 location track",
    bad,
    { "video/v.mp4": mp4({ udta: sound({ kind: "meta", format: "mett" }) }) },
    /isn't video or audio/,
  ],
  [
    "mp4 second video track",
    bad,
    { "video/v.mp4": mp4({ udta: sound({ kind: "vide", format: "avc1" }) }) },
    /more than one video track/,
  ],
  [
    "mp4 outside file path",
    bad,
    { "video/v.mp4": mp4({ url: box("url ", u32(0), "file:///" + SECRET) }) },
    /address/,
  ],
  [
    "mp4 colour profile with device tag",
    bad,
    { "video/v.mp4": mp4({ colr: box("colr", "prof", badProfile()) }) },
    /extra data in the color profile \(mmod\)/,
  ],
  [
    "mp4 plain nclx colour",
    ok,
    { "video/v.mp4": mp4({ colr: box("colr", "nclx", zero(7)) }) },
  ],
  [
    "mp4 cut short",
    bad,
    { "video/v.mp4": mp4().subarray(0, 3000) },
    /can't be checked/,
  ],
  [
    "mp4 fragmented, from Chromium",
    bad,
    { "video/v.mp4": fragmented },
    /can't be checked/,
  ],
  [
    "mp4 8 MB exactly",
    ok,
    {
      "video/v.mp4": mp4({
        data: Buffer.alloc(8 * KB * KB - mp4({ data: zero(0) }).length),
      }),
    },
  ],
  [
    "mp4 over 8 MB",
    bad,
    { "video/v.mp4": mp4({ data: zero(8 * KB * KB) }) },
    /8 MB/,
  ],
  [
    "cover over 150 KB",
    bad,
    { "video/c.webp": paddedWebp(150 * KB + 2) },
    /150 KB/,
  ],
  ["webp outside the folders", bad, { "a.webp": webp }, /belongs/],
  ["mp4 outside the folders", bad, { "clips/a.mp4": mp4() }, /belongs/],
  [
    "portrait: light + dark + shared fit per mode",
    ok,
    {
      "portrait/p-light.webp": paddedWebp(60 * KB),
      "portrait/p-dark.webp": paddedWebp(60 * KB),
      "portrait/color.webp": paddedWebp(40 * KB),
    },
  ],
  [
    "portrait: dark only is over",
    bad,
    {
      "portrait/p-light.webp": paddedWebp(50 * KB),
      "portrait/p-dark.webp": paddedWebp(61 * KB),
      "portrait/color.webp": paddedWebp(40 * KB),
    },
    /dark(?!.*light)/,
  ],
  [
    "portrait: shared alone is over",
    bad,
    { "portrait/color.webp": paddedWebp(101 * KB) },
    /light[\s\S]*dark/,
  ],
  [
    "portrait: JSON counts compressed",
    ok,
    {
      "portrait/p.webp": paddedWebp(90 * KB),
      "portrait/lines.json": "[1,2,3]".repeat(30000),
    },
  ],
  [
    "portrait: JSON that doesn't compress",
    bad,
    {
      "portrait/p.webp": paddedWebp(50 * KB),
      "portrait/lines.json": randomBytes(56 * KB).toString("base64"),
    },
    /100 KB/,
  ],
  ["pdf that isn't a PDF", bad, { "a.pdf": SECRET }, /can't be checked/],
  [
    "pdf hidden name",
    bad,
    { "a.pdf": pdf("2 0 obj\n<</#41uthor(x)>>\nendobj\n") },
    /author/,
  ],
  [
    "pdf photo with EXIF",
    bad,
    {
      "a.pdf": pdf(
        `2 0 obj\n<</Filter/DCTDecode>>\nstream\n\xff\xd8\xff\xe1\0\x40Exif\0\0${SECRET}\nendstream\nendobj\n`,
      ),
    },
    /EXIF/,
  ],
  [
    "clean FFmpeg video with an empty tag list",
    ok,
    { "video/v.mp4": mp4({ udta: emptyTags() }) },
  ],
  [
    "tag list with a name in it",
    bad,
    {
      "video/v.mp4": mp4({ udta: emptyTags(Buffer.from("\0\0\0\0" + SECRET)) }),
    },
    /user data/,
  ],
  [
    "other user data",
    bad,
    { "video/v.mp4": mp4({ udta: box("udta", box("\xa9xyz", SECRET)) }) },
    /user data/,
  ],
  [
    "encoder note in the video setup",
    bad,
    { "video/v.mp4": mp4({ config: "x265 (build 199) - options: " }) },
    /encoder/,
  ],
  [
    "pdf filter stored elsewhere",
    bad,
    { "a.pdf": pdf(stream("/Filter 3 0 R", deflateSync(hidden))) },
    /can't be checked/,
  ],
  [
    "pdf packed twice",
    bad,
    {
      "a.pdf": pdf(
        stream(
          "/Filter[/FlateDecode/FlateDecode]",
          deflateSync(deflateSync(hidden)),
        ),
      ),
    },
    /author/,
  ],
  [
    "pdf packed, then as hex",
    bad,
    {
      "a.pdf": pdf(
        stream("/Filter[/FlateDecode /ASCIIHexDecode]", deflateSync(hex)),
      ),
    },
    /can't be checked/,
  ],
  [
    "pdf with a line break before obj",
    bad,
    {
      "a.pdf": pdf(
        stream("/Filter/FlateDecode", deflateSync(hidden), "2 0\nobj\n"),
      ),
    },
    /author/,
  ],
  [
    "pdf stream after a lone CR",
    bad,
    {
      "a.pdf": pdf(
        stream("/Filter/FlateDecode", deflateSync(hidden), "2 0 obj\n", "\r"),
      ),
    },
    /author/,
  ],
  [
    "pdf predictor",
    bad,
    {
      "a.pdf": pdf(
        stream(
          "/Type/ObjStm/Filter/FlateDecode/DecodeParms<</Predictor 12>>",
          deflateSync(hidden),
        ),
      ),
    },
    /can't be checked|author/,
  ],
  [
    "pdf photo with IPTC",
    bad,
    {
      "a.pdf": pdf(
        stream(
          "/Filter/DCTDecode",
          "\xff\xd8\xff\xed\0\x40Photoshop 3.0\0" + SECRET,
        ),
      ),
    },
    /IPTC/,
  ],
  [
    "pdf plain packed stream",
    ok,
    {
      "a.pdf": pdf(
        stream("/Filter/FlateDecode", deflateSync("BT (Hello) Tj ET")),
      ),
    },
  ],
  [
    "exif inside the picture data",
    bad,
    { "a.png": pngWith(chunk("IDAT", cat("Exif\0\0", gps))) },
    /EXIF/,
  ],
  [
    "folder with a built-in name",
    bad,
    { "constructor/a.webp": webp },
    /belongs/,
  ],
  [
    "webp with a person's name in its color profile",
    bad,
    { "screens/a.webp": webpProfile(profileSaying(mluc(SECRET))) },
    /description/,
  ],
  [
    "name in a PNG's profile",
    bad,
    { "a.png": pngWith(iccp(profileSaying(mluc(SECRET)))) },
    /description/,
  ],
  [
    "name in a video's profile",
    bad,
    {
      "video/v.mp4": mp4({
        colr: box("colr", "prof", profileSaying(mluc(SECRET))),
      }),
    },
    /description/,
  ],
  [
    "name after a standard name",
    bad,
    { "screens/a.webp": webpProfile(profileSaying(mluc("sRGB " + SECRET))) },
    /description/,
  ],
  [
    "name in a second language",
    bad,
    { "screens/a.webp": webpProfile(profileSaying(mluc("sRGB", SECRET))) },
    /description/,
  ],
  [
    "name in an old description",
    bad,
    { "screens/a.webp": webpProfile(profileSaying(oldDesc(SECRET))) },
    /description/,
  ],
  [
    "name in an old description's Unicode text",
    bad,
    { "screens/a.webp": webpProfile(profileSaying(oldDesc("sRGB", SECRET))) },
    /description/,
  ],
  [
    "name in an old description's Mac text",
    bad,
    {
      "screens/a.webp": webpProfile(profileSaying(oldDesc("sRGB", "", SECRET))),
    },
    /description/,
  ],
  [
    "description in an unknown format",
    bad,
    {
      "screens/a.webp": webpProfile(profileSaying(cat("text", u32(0), SECRET))),
    },
    /can't be checked/,
  ],
  [
    "name as the PNG's own label for its profile",
    bad,
    {
      "a.png": pngWith(
        chunk("iCCP", cat(SECRET, "\0\0", deflateSync(profileIn()))),
      ),
    },
    /description/,
  ],
  [
    "Display P3 profile",
    ok,
    { "screens/a.webp": webpProfile(profileSaying(mluc("Display P3"))) },
  ],
  [
    "old sRGB profile",
    ok,
    {
      "screens/a.webp": webpProfile(
        profileSaying(oldDesc("sRGB IEC61966-2.1")),
      ),
    },
  ],
  [
    "color profile with 200 plain tags",
    ok,
    { "a.png": pngWith(iccp(profileWithTags(200, "cprt"))) },
  ],
  [
    "color profile with 201 tags, the last one hidden",
    bad,
    { "a.png": pngWith(iccp(profileWithTags(201, "mmod"))) },
    /can't be checked: .*tags/,
  ],
  ["sound: one plain track", ok, withSound()],
  ["sound: a track with no name", ok, withSound({ name: "" })],
  [
    "sound: two tracks",
    bad,
    { "video/v.mp4": mp4({ udta: cat(sound(), sound()) }) },
    /more than one audio track/,
  ],
  [
    "sound: a second track that doesn't say what it is",
    bad,
    { "video/v.mp4": mp4({ udta: cat(sound(), without("hdlr", sound())) }) },
    /doesn't say what it is/,
  ],
  [
    "sound: a second track that says it is video",
    bad,
    {
      "video/v.mp4": mp4({
        udta: cat(sound(), sound({ kind: "vide", name: "" })),
      }),
    },
    /isn't what it says/,
  ],
  [
    "sound: a second video track that says it is sound",
    bad,
    { "video/v.mp4": mp4({ udta: sound({ format: "avc1", name: "" }) }) },
    /isn't what it says/,
  ],
  [
    "sound: a track with no format",
    bad,
    { "video/v.mp4": mp4({ udta: without("stsd", sound()) }) },
    /isn't what it says/,
  ],
  [
    "sound: no video beside it",
    bad,
    {
      "video/v.mp4": cat(
        box("ftyp", "isom"),
        box("moov", sound()),
        box("mdat", zero(9)),
      ),
    },
    /no video/,
  ],
  ["sound: a track name", bad, withSound({ name: SECRET }), /track name/],
  [
    "sound: the video's name on the audio track",
    bad,
    withSound({ name: "VideoHandler" }),
    /track name/,
  ],
  [
    "sound: a name after the standard one",
    bad,
    withSound({ name: "SoundHandler\0" + SECRET }),
    /track name/,
  ],
  ["sound: a date", bad, withSound({ time: 3900000000 }), /date/],
  [
    "sound: an encoder's maker",
    bad,
    withSound({ vendor: "\0\0\0\0appl" }),
    /encoder/,
  ],
  [
    "sound: an encoder note in the setup",
    bad,
    withSound({ setup: "Lavc61.1" }),
    /encoder/,
  ],
  [
    "sound: text in the setup",
    bad,
    withSound({ setup: "\x11\x90" + SECRET }),
    /can't be checked/,
  ],
  ["sound: an address", bad, withSound({ flags: "\x40" }), /can't be checked/],
  [
    "sound: an unknown part of the setup",
    bad,
    withSound({ more: part(9, SECRET) }),
    /can't be checked/,
  ],
  [
    "sound: text in the last part of the setup",
    bad,
    withSound({ sl: "\x02" + SECRET }),
    /can't be checked/,
  ],
  [
    "sound: another file's address",
    bad,
    withSound({ url: box("url ", u32(0), "file:///" + SECRET) }),
    /address/,
  ],
  [
    "sound: a format it doesn't know",
    bad,
    withSound({ format: "alac" }),
    /can't be checked/,
  ],
  ["no extension", bad, { README: "x" }, /type/],
  ["hidden file", bad, { ".DS_Store": "x" }, /type/],
  ["link to a file", bad, { "a.txt": link }, /can't be checked/],
];

/** Makes the case's folder and runs the check on it. Returns what went wrong, if anything. */
async function run(root: string, [title, code, files, pattern]: Case) {
  const folder = mkdtempSync(join(root, "case-"));
  for (const [name, data] of Object.entries(files)) {
    const file = join(folder, name);
    mkdirSync(dirname(file), { recursive: true });
    if (data === link) symlinkSync(checker, file);
    else {
      writeFileSync(
        file,
        typeof data === "string"
          ? Buffer.from(data, "latin1")
          : (data as Buffer),
      );
    }
  }
  const check = spawn(process.execPath, [checker, folder]);
  let text = "";
  check.stdout.on("data", (data) => (text += data));
  check.stderr.on("data", (data) => (text += data));
  const exit = await new Promise<number | null>((resolve, reject) => {
    check.on("error", reject);
    check.on("close", resolve);
  });
  rmSync(folder, { recursive: true });

  const wrong = [
    exit !== code && `it exits with ${exit}, not ${code}`,
    /^\s+at /m.test(text) && "it crashes",
    pattern && !pattern.test(text) && `it doesn't say ${pattern}`,
    text.includes(SECRET) && "it prints the private detail",
  ].filter(Boolean);
  if (wrong.length === 0) return null;
  return `✘ ${title}: ${wrong.join(", ")}\n${text.replaceAll(SECRET, "(hidden)").replace(/^/gm, "    ")}`;
}

const root = mkdtempSync(join(tmpdir(), "public-files-cases-"));
const failures: string[] = [];
const waiting = [...cases];
async function work() {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const failure = await run(root, next);
    if (failure) failures.push(failure);
  }
}
try {
  await Promise.all(Array.from({ length: availableParallelism() }, work));
} finally {
  rmSync(root, { recursive: true, force: true });
}
for (const failure of failures) console.error(failure);
console.log(
  `${cases.length - failures.length} of ${cases.length} made-up cases get the right answer from the public files check.`,
);
process.exitCode = failures.length > 0 ? 1 : 0;
