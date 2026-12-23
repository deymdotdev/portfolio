import { readFileSync } from "node:fs";

type HeaderRule = {
  source: string;
  headers: { key: string; value: string }[];
};

const vercelConfig = JSON.parse(
  readFileSync(new URL("./vercel.json", import.meta.url), "utf8"),
) as { headers?: HeaderRule[] };

// Vercel's `source` uses path-to-regexp syntax. Only the catch-all is
// supported here, so a new pattern fails loudly instead of being skipped.
function matches(source: string, path: string): boolean {
  if (source === "/(.*)") return path.startsWith("/");
  throw new Error(
    `vercel-headers.ts can't match the source "${source}" from vercel.json yet. Teach it this pattern.`,
  );
}

/** The response headers vercel.json sends for a path. */
export function headersForPath(path: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rule of vercelConfig.headers ?? []) {
    if (!matches(rule.source, path)) continue;
    for (const { key, value } of rule.headers) result[key] = value;
  }
  return result;
}
