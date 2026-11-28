// Friday Meridian v5.1 — entry runner for the make.fun news-image bounty
// of 27 November 2026 (competition news-image-20261127).
//
// What this file does: it takes the finished newspaper image that sits next
// to it (entry.png), checks that the file is exactly the image it claims to
// be, and stages a byte-identical copy at /output/entry.png, which is where
// the make.fun runner looks for the entry. Nothing is drawn or edited here —
// the picture itself was produced beforehand by a self-checking generator
// (it finds and repairs its own layout defects: map pins in the sea, text
// collisions, gaps, overflow, 300px legibility, contrast and margins).
// This script only guards the hand-off: if any check fails it refuses to
// write anything and exits non-zero, so a wrong file can never be submitted
// silently.
//
// Expected file (Friday Meridian v5.1, 1024x1024, 27 stories):
//   MD5    5d7864ef63b5e8d74d8b9d1f7af59d41
//   SHA-256 70f8cde9421c8a4aec3b0463132ca4ec08a4e20683da6db469e119605dd5daf5
//   Size   123481 bytes
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, "entry.png");
const OUT_DIR = "/output";
const OUT = join(OUT_DIR, "entry.png");

const EXPECTED_MD5 = "5d7864ef63b5e8d74d8b9d1f7af59d41";
const EXPECTED_SHA256 =
  "70f8cde9421c8a4aec3b0463132ca4ec08a4e20683da6db469e119605dd5daf5";
const EXPECTED_BYTES = 123481;

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

function hexDigest(buf: Buffer, algo: string): string {
  return createHash(algo).update(buf).digest("hex");
}

if (!existsSync(SRC)) fail(`missing source image: ${SRC}`);

const bytes = readFileSync(SRC);

// 1. PNG signature (8 magic bytes).
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (bytes.length < 8 || !bytes.subarray(0, 8).equals(PNG_MAGIC)) {
  fail("entry.png is not a PNG file (bad magic bytes)");
}

// 1b. IHDR chunk: the picture must be exactly 1024x1024.
const IHDR_TYPE = bytes.subarray(12, 16).toString("latin1");
if (IHDR_TYPE !== "IHDR") fail(`first PNG chunk is ${IHDR_TYPE}, expected IHDR`);
const ihdrWidth = bytes.readUInt32BE(16);
const ihdrHeight = bytes.readUInt32BE(20);
if (ihdrWidth !== 1024 || ihdrHeight !== 1024) {
  fail(`IHDR is ${ihdrWidth}x${ihdrHeight}, expected 1024x1024`);
}

// 2. Exact byte size.
if (bytes.length !== EXPECTED_BYTES) {
  fail(`entry.png is ${bytes.length} bytes, expected ${EXPECTED_BYTES}`);
}

// 3. Content hashes — the image must be Friday Meridian v5.1, nothing else.
if (hexDigest(bytes, "md5") !== EXPECTED_MD5) fail("entry.png MD5 mismatch");
if (hexDigest(bytes, "sha256") !== EXPECTED_SHA256) {
  fail("entry.png SHA-256 mismatch");
}

// 4. Stage a byte-identical copy to /output/entry.png.
mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(SRC, OUT);

// 5. Re-verify what was written.
const staged = readFileSync(OUT);
if (hexDigest(staged, "md5") !== EXPECTED_MD5) {
  fail("/output/entry.png MD5 mismatch after copy");
}
if (statSync(OUT).size !== EXPECTED_BYTES) {
  fail("/output/entry.png has the wrong byte size after copy");
}

console.log(
  `OK: staged /output/entry.png (1024x1024, ${EXPECTED_BYTES} bytes, md5=${EXPECTED_MD5})`,
);
