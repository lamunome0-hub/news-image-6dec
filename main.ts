// World News — 6 December 2026
// Copies the entry image to the output directory (deterministic: same bytes every run).
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const here = dirname(fileURLToPath(import.meta.url));
const srcPath = join(here, "entry.png");

// Verify the source image exists and is within the 1 MiB competition limit.
if (!existsSync(srcPath)) {
  throw new Error(`entry.png not found at ${srcPath}`);
}
const srcSize = statSync(srcPath).size;
if (srcSize > MAX_BYTES) {
  throw new Error(`entry.png is ${srcSize} bytes, over the 1 MiB limit`);
}
const bytes = readFileSync(srcPath);
if (bytes.length !== srcSize) {
  throw new Error(`read size mismatch: got ${bytes.length} bytes, expected ${srcSize}`);
}

mkdirSync(outDir, { recursive: true });
const destPath = join(outDir, "entry.png");
writeFileSync(destPath, bytes);

// Verify the copy landed intact: same size and identical bytes.
const written = readFileSync(destPath);
if (written.length !== bytes.length || !written.equals(bytes)) {
  throw new Error(`copy mismatch: wrote ${written.length} bytes, expected ${bytes.length}`);
}
console.log(`Wrote entry.png (${written.length} bytes)`);
