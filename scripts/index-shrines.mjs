#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/index-shrines.mjs
 *
 * Runs as a prebuild step. Scans public/shrine/*.html (excluding the
 * _template.html), and writes src/data/shrines.json — a list of shrines
 * that the Nav imports to populate the Shrines dropdown.
 *
 * Custom display label: each shrine HTML can optionally start with a
 * comment like:
 *
 *   <!-- title: My Favorite Show -->
 *
 * If present, that's used as the dropdown label. Otherwise the label is
 * derived from the filename: "breaking-bad" → "Breaking Bad".
 *
 * Add a new shrine:
 *   1. cp public/shrine/_template.html public/shrine/my-new-thing.html
 *   2. edit
 *   3. next build (or pnpm tau publish) — it appears in the dropdown.
 * ───────────────────────────────────────────────────────────────────────────── */

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const SHRINE_DIR = join(ROOT, "public", "shrine");
const OUT_FILE   = join(ROOT, "src", "data", "shrines.json");

function titleCase(slug) {
  return slug
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function readTitle(html, fallback) {
  const m = html.match(/<!--\s*title:\s*(.+?)\s*-->/i);
  return m ? m[1] : fallback;
}

const files = readdirSync(SHRINE_DIR)
  .filter((name) => name.endsWith(".html") && name !== "_template.html");

const shrines = files
  .map((name) => {
    const slug = name.replace(/\.html$/, "");
    const html = readFileSync(join(SHRINE_DIR, name), "utf8");
    return {
      slug,
      label: readTitle(html, titleCase(slug)),
      href: `/shrine/${name}`,
    };
  })
  .sort((a, b) => a.label.localeCompare(b.label));

mkdirSync(dirname(OUT_FILE), { recursive: true });
writeFileSync(OUT_FILE, JSON.stringify(shrines, null, 2) + "\n");
console.log(`[shrines] ${shrines.length} shrines → ${OUT_FILE}`);
