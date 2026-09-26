/**
 * Compresses the homepage-2 hero clip into web-ready files.
 *
 *   npm run video:hero
 *
 * Writes:
 *   public/videos/hero.mp4     H.264, 1080p max, no audio, faststart
 *   public/videos/hero.webm    VP9, same resolution, no audio
 *   public/videos/hero-poster.webp
 *
 * Requires ffmpeg on PATH. Source stays in public/vidoes/ and is not deployed.
 */

import { existsSync, mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "public/vidoes/site.mp4");
const outDir = join(root, "public/videos");
const mp4 = join(outDir, "hero.mp4");
const webm = join(outDir, "hero.webm");
const poster = join(outDir, "hero-poster.webp");

const SCALE = "scale=-2:'min(1080,ih)'";

if (!existsSync(source)) {
  throw new Error(`Video not found: ${source}`);
}

if (spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).error) {
  throw new Error("ffmpeg not found on PATH. Install it, then re-run.");
}

mkdirSync(outDir, { recursive: true });

function run(label, args) {
  console.log(`\n${label}\n  ffmpeg ${args.join(" ")}\n`);
  const result = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (result.status !== 0) {
    throw new Error(`${label} failed (exit ${result.status})`);
  }
}

function mb(file) {
  return `${(statSync(file).size / 1048576).toFixed(2)} MB`;
}

run("Poster", [
  "-y",
  "-v", "error",
  "-i", source,
  "-vf", SCALE,
  "-frames:v", "1",
  poster,
]);

run("H.264 MP4", [
  "-y",
  "-v", "error",
  "-i", source,
  "-vf", SCALE,
  "-r", "24",
  "-c:v", "libx264",
  "-crf", "28",
  "-preset", "medium",
  "-pix_fmt", "yuv420p",
  "-movflags", "+faststart",
  "-an",
  mp4,
]);

run("VP9 WebM", [
  "-y",
  "-v", "error",
  "-i", source,
  "-vf", SCALE,
  "-r", "24",
  "-c:v", "libvpx-vp9",
  "-crf", "32",
  "-b:v", "0",
  "-row-mt", "1",
  "-cpu-used", "4",
  "-pix_fmt", "yuv420p",
  "-an",
  webm,
]);

console.log(
  `\nDone\n  poster  ${mb(poster)}\n  mp4     ${mb(mp4)}\n  webm    ${mb(webm)}\n`
);
