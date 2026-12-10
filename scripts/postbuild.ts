/**
 * Writes `_headers` and `robots.txt` from worker/headers.ts after the
 * prerender. The Worker sets the same headers on everything it serves; these
 * cover anything Cloudflare serves without it. (404.html is moved into place
 * by `buildEnd` in react-router.config.ts, and checked by check-build.ts.)
 */

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ASSET_CACHE,
  INDEXABLE,
  SAFETY_HEADERS,
  UNLISTED_ROBOTS,
} from "../worker/headers";

const OUT = fileURLToPath(new URL("../build/client", import.meta.url));

const headers = [
  "/*",
  ...Object.entries(SAFETY_HEADERS).map(([k, v]) => `  ${k}: ${v}`),
  "",
  // Vite names these files by content hash, so they never change.
  "/assets/*",
  `  Cache-Control: ${ASSET_CACHE}`,
  "",
].join("\n");
await writeFile(join(OUT, "_headers"), headers, "utf8");
console.log("Emitted build/client/_headers");

if (!INDEXABLE) {
  await writeFile(join(OUT, "robots.txt"), UNLISTED_ROBOTS, "utf8");
  console.log("Emitted build/client/robots.txt (unlisted: disallow all)");
}
