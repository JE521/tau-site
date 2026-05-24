#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/index-albums.mjs
 *
 * Runs as a prebuild step (and is also kicked off by the CLI after every
 * `tau album new` / `tau album delete`). Scans public/images/ and writes
 * src/data/albums.json — a list of albums the Nav imports to populate the
 * Gallery dropdown.
 *
 * Always includes:
 *   - the virtual "all" entry at the top
 *   - the default albums (projects, travel, misc) even if empty
 * Plus any other directories tau has created under public/images/.
 *
 * Each entry: { slug, label, href, count }
 * ───────────────────────────────────────────────────────────────────────────── */

import { readdirSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const IMAGES_DIR = join(ROOT, "public", "images");
const OUT_FILE   = join(ROOT, "src", "data", "albums.json");

const DEFAULTS = ["projects", "travel", "misc"];
const PHOTO_EXT = /\.(jpe?g|png|gif|webp|avif)$/i;

function titleCase(slug) {
  return slug.split(/[-_]/).map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" ");
}

function countPhotos(dir) {
  if (!existsSync(dir)) return 0;
  return readdirSync(dir).filter((f) => PHOTO_EXT.test(f)).length;
}

const discovered = existsSync(IMAGES_DIR)
  ? readdirSync(IMAGES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  : [];

const allSlugs = Array.from(new Set([...DEFAULTS, ...discovered])).sort();

const entries = [
  // virtual "all" entry first
  {
    slug:  "all",
    label: "All",
    href:  "/gallery/all",
    count: allSlugs.reduce((sum, s) => sum + countPhotos(join(IMAGES_DIR, s)), 0),
  },
  ...allSlugs.map((slug) => ({
    slug,
    label: titleCase(slug),
    href:  `/gallery/${slug}`,
    count: countPhotos(join(IMAGES_DIR, slug)),
  })),
];

mkdirSync(dirname(OUT_FILE), { recursive: true });
writeFileSync(OUT_FILE, JSON.stringify(entries, null, 2) + "\n");
console.log(`[albums] ${entries.length - 1} albums (+ all) → ${OUT_FILE}`);
