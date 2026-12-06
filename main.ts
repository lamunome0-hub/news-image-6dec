// World News — 6 December 2026: the entry program.
//
// The image itself (entry.png, the newspaper front page) already sits next to
// this file in the repository. This program has one job: carry those exact
// bytes to the grader's output folder, and refuse to pretend it succeeded if
// anything about the picture or the copy looks wrong.
//
// It reads the picture once, checks it is a real PNG inside the gate's size
// limits, writes it out, then reads the copy back and proves the two match
// byte for byte. No network, no drawing, no randomness: the same input always
// produces the same output file.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the destination instead.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The gate's limits for this competition: at most 1 MiB, at most 1024x1024.
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

// A PNG always opens with these eight bytes; anything else is not a PNG.
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const destPath = join(outDir, "entry.png");

function fail(message: string): never {
  throw new Error(`entry: ${message}`);
}

function readU32BE(bytes: Buffer, at: number): number {
  return (
    ((bytes[at]! << 24) |
      (bytes[at + 1]! << 16) |
      (bytes[at + 2]! << 8) |
      bytes[at + 3]!) >>>
    0
  );
}

// Read the picture that ships with this repository.
const picture = readFileSync(sourcePath);

// It must really be a PNG: the first eight bytes are the PNG signature, and
// the first chunk must be IHDR, whose fields carry the pixel dimensions.
if (picture.length < 24) fail(`entry.png is only ${picture.length} bytes, too short to be a PNG`);
for (let i = 0; i < PNG_SIGNATURE.length; i++) {
  if (picture[i] !== PNG_SIGNATURE[i]) fail("entry.png does not start with the PNG signature");
}
if (picture.toString("ascii", 12, 16) !== "IHDR") fail("entry.png has no IHDR chunk where a PNG must have one");
const width = readU32BE(picture, 16);
const height = readU32BE(picture, 20);

// The gate refuses pictures past its limits, so say so here instead of
// silently handing the grader a file it will reject.
if (picture.length > MAX_BYTES) fail(`entry.png is ${picture.length} bytes (max ${MAX_BYTES})`);
if (width > MAX_SIDE || height > MAX_SIDE) fail(`entry.png is ${width}x${height} (max ${MAX_SIDE}x${MAX_SIDE})`);
if (width < 1 || height < 1) fail(`entry.png is ${width}x${height}, not a picture`);

// A whole PNG ends with its IEND chunk: four zero length bytes, the letters
// IEND, and the chunk's checksum. A file cut short has no such ending, so
// check for it before handing the picture to the grader.
const IEND_TAIL = [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
const tail = picture.subarray(picture.length - IEND_TAIL.length);
for (let i = 0; i < IEND_TAIL.length; i++) {
  if (tail[i] !== IEND_TAIL[i]) fail("entry.png does not end with a complete IEND chunk");
}

// Deliver the copy, then read it back and compare every byte.
mkdirSync(outDir, { recursive: true });
writeFileSync(destPath, picture);
const delivered = readFileSync(destPath);
if (!delivered.equals(picture)) fail("the copy at entry.png differs from the source");

console.log(`Wrote entry.png (${picture.length} bytes, ${width}x${height}) to ${destPath}`);
