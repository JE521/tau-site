/* ─────────────────────────────────────────────────────────────────────────────
 * Music: filesystem scanner + metadata merger.
 *
 * Source of truth is split across two places:
 *
 *   1. public/music/<file>      — the actual audio file
 *   2. src/data/tracks.json     — title + release-date metadata per file
 *
 * tracks.json keeps the ORDER you want (it controls list rendering) and the
 * original release date (independent of when the file landed on disk —
 * because mtime would lie after a fresh clone or a CLI re-copy).
 *
 * Files on disk WITHOUT a tracks.json entry still show up — they get a
 * filename-derived title and the file mtime as the date, and sort to the
 * bottom. So you can drop a track in and it appears immediately, then add
 * metadata when you get around to it.
 *
 * Files in tracks.json that are MISSING from disk are filtered out (instead
 * of rendering a broken player).
 * ───────────────────────────────────────────────────────────────────────────── */

import { readdirSync, statSync, existsSync } from "node:fs";
import { join, parse } from "node:path";
import trackMeta from "@/data/tracks.json";

const AUDIO_EXTS = /\.(mp3|ogg|wav|flac|m4a)$/i;

export type Track = {
  file: string;       // bare filename, e.g. "Meloblick.mp3"
  src: string;        // public URL ("/music/Meloblick.mp3")
  title: string;      // display title
  date: string;       // ISO YYYY-MM-DD
  hasMeta: boolean;   // true if it came from tracks.json
};

type RawMeta = { file: string; title?: string; date?: string };

function musicRoot(): string {
  return join(
    /* turbopackIgnore: true */ process.cwd(),
    "public",
    "music"
  );
}

function deriveTitle(filename: string): string {
  return parse(filename).name.replace(/[-_]+/g, " ").trim();
}

export function listTracks(): Track[] {
  const dir = musicRoot();
  if (!existsSync(dir)) return [];

  const onDisk = new Set(
    readdirSync(dir).filter((f) => AUDIO_EXTS.test(f))
  );

  const meta = trackMeta as RawMeta[];
  const seen = new Set<string>();
  const ordered: Track[] = [];

  // 1. Tracks listed in tracks.json (in the JSON's order) — only the ones
  //    whose file actually exists.
  for (const m of meta) {
    if (!onDisk.has(m.file)) continue;
    ordered.push({
      file: m.file,
      src: `/music/${m.file}`,
      title: m.title || deriveTitle(m.file),
      date: m.date || "1970-01-01",
      hasMeta: true,
    });
    seen.add(m.file);
  }

  // 2. Orphans — files on disk but not in tracks.json. Sorted by mtime desc.
  const orphans: Track[] = [];
  for (const f of onDisk) {
    if (seen.has(f)) continue;
    const mtime = statSync(join(dir, f)).mtime;
    orphans.push({
      file: f,
      src: `/music/${f}`,
      title: deriveTitle(f),
      date: mtime.toISOString().slice(0, 10),
      hasMeta: false,
    });
  }
  orphans.sort((a, b) => (a.date < b.date ? 1 : -1));

  return [...ordered, ...orphans];
}
