// Copies @ffmpeg/ffmpeg's ESM files to public/ so the browser loads them from our own origin.
// (Turbopack can't bundle its `new Worker(new URL(...))`, and workers must be same-origin.)
// Run after upgrading @ffmpeg/ffmpeg:  npm run vendor:ffmpeg
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const from = "node_modules/@ffmpeg/ffmpeg/dist/esm";
const to = "public/vendor/ffmpeg";

rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from)) {
  if (file.endsWith(".js")) cpSync(join(from, file), join(to, file));
}
writeFileSync(
  join(to, "README.txt"),
  "Copied from @ffmpeg/ffmpeg (MIT license). Do not edit; run `npm run vendor:ffmpeg`.\n"
);
console.log(`Copied ffmpeg.wasm ESM files to ${to}`);
