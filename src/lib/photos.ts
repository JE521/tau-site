/* ─────────────────────────────────────────────────────────────────────────────
 * Photo directory scanner.
 *
 * Reads public/images/<album>/ at build time and returns the list of files.
 * No JSON index file, no CLI command needed — tau just drops JPGs into the
 * right folder and rebuilds.
 *
 * Server-only — relies on `node:fs`. Safe inside server components (App
 * Router); never import from a "use client" file.
 *
 * Returns photos sorted newest first (by file mtime). When tau adds a photo,
 * it appears at the top of its album AND on the "all" page.
 * ───────────────────────────────────────────────────────────────────────────── */

import { readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const PHOTO_EXTS = /\.(jpe?g|png|gif|webp|avif)$/i;

export type Photo = {
  album: string;
  filename: string;
  src: string;        // public URL ("/images/<album>/<filename>")
  mtime: string;      // ISO timestamp
};

/** Project-root path to public/images. */
function imagesRoot(): string {
  return join(
    /* turbopackIgnore: true */ process.cwd(),
    "public",
    "images"
  );
}

/** List every album folder under public/images/. */
export function listAlbums(): string[] {
  const root = imagesRoot();
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

/** Photos in one album, newest first. Returns [] if the album doesn't exist. */
export function listPhotos(album: string): Photo[] {
  const dir = join(imagesRoot(), album);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => PHOTO_EXTS.test(name))
    .map<Photo>((name) => ({
      album,
      filename: name,
      src: `/images/${album}/${name}`,
      mtime: statSync(join(dir, name)).mtime.toISOString(),
    }))
    .sort((a, b) => (a.mtime < b.mtime ? 1 : -1));
}

/** All photos across all albums, newest first. */
export function listAllPhotos(): Photo[] {
  const photos: Photo[] = [];
  for (const album of listAlbums()) {
    photos.push(...listPhotos(album));
  }
  photos.sort((a, b) => (a.mtime < b.mtime ? 1 : -1));
  return photos;
}

/** Count of photos per album, in declared order. */
export function albumCounts(): { album: string; count: number }[] {
  return listAlbums().map((album) => ({
    album,
    count: listPhotos(album).length,
  }));
}
