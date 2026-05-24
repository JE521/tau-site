/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/cli/lib/data.mjs
 *
 * Read/write JSON data files atomically. Atomic = write to a temp file then
 * rename — if the process dies mid-write, the original is never corrupted.
 *
 * All paths in this module are resolved relative to the project root (the
 * directory containing package.json).
 * ───────────────────────────────────────────────────────────────────────────── */

import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(HERE, "..", "..", "..");

/** Resolve a project-relative path to absolute. */
export function fromRoot(...parts) {
  return resolve(ROOT, ...parts);
}

/** Read a JSON file relative to the project root. Returns the parsed value. */
export function readJson(relPath) {
  const abs = fromRoot(relPath);
  if (!existsSync(abs)) {
    throw new Error(`data file not found: ${relPath}`);
  }
  return JSON.parse(readFileSync(abs, "utf8"));
}

/** Write a JSON file atomically. Pretty-prints with 2 spaces + trailing newline. */
export function writeJson(relPath, value) {
  const abs = fromRoot(relPath);
  mkdirSync(dirname(abs), { recursive: true });
  const tmp = abs + "." + randomBytes(4).toString("hex") + ".tmp";
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  renameSync(tmp, abs);
}

/** kebab-case-ify a string for use as an id / slug. */
export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")  // strip accents
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "untitled";
}

/** Return a slug, appending -2 / -3 / ... until it's unique against existing ids. */
export function uniqueSlug(base, existingIds) {
  let s = base;
  let n = 2;
  while (existingIds.has(s)) {
    s = `${base}-${n}`;
    n += 1;
  }
  return s;
}
