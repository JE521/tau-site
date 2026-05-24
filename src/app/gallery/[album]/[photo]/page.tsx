/* /gallery/[album]/[photo] — single-photo detail page.
 *
 * Generated statically for every (album, photo) pair under public/images/.
 * The URL keeps the original filename (with extension), which keeps the
 * routing simple and matches the actual file on disk.
 *
 *   public/images/projects/bubred3.jpeg  →  /gallery/projects/bubred3.jpeg/
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { listAlbums, listPhotos } from "@/lib/photos";

const DEFAULT_ALBUMS = ["projects", "travel", "misc"];

export function generateStaticParams() {
  // every photo in every real album, plus the virtual "all" album which
  // re-emits each (album, photo) pair so /gallery/all/<file> works too.
  const params: { album: string; photo: string }[] = [];
  const realAlbums = new Set<string>([...DEFAULT_ALBUMS, ...listAlbums()]);

  for (const album of realAlbums) {
    for (const p of listPhotos(album)) {
      params.push({ album, photo: p.filename });
    }
  }
  // "all" is a virtual album — same photo set as the union of real albums.
  for (const album of realAlbums) {
    for (const p of listPhotos(album)) {
      // Use the real album in the params so the photo can be looked up.
      // Route is /gallery/all/<filename>, but we read the file from its
      // real album folder below.
      params.push({ album: "all", photo: p.filename });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ album: string; photo: string }>;
}) {
  const { album, photo } = await params;
  return { title: `${photo} — /gallery/${album} — τ` };
}

export default async function PhotoDetail({
  params,
}: {
  params: Promise<{ album: string; photo: string }>;
}) {
  const { album, photo } = await params;

  // Where does this photo physically live? In real albums it's straightforward;
  // for the "all" route we have to search every album for a matching filename.
  let resolvedAlbum = album;
  let src: string | null = null;

  if (album === "all") {
    for (const a of new Set<string>([...DEFAULT_ALBUMS, ...listAlbums()])) {
      const hit = listPhotos(a).find((p) => p.filename === photo);
      if (hit) { resolvedAlbum = a; src = hit.src; break; }
    }
  } else {
    const hit = listPhotos(album).find((p) => p.filename === photo);
    if (hit) src = hit.src;
  }

  if (!src) notFound();

  const backHref = `/gallery/${album}`;

  return (
    <>
      <PageHeader
        path={`~/gallery/${album}/${photo}`}
        title={photo}
        blurb={album === "all" ? `from /${resolvedAlbum}` : `in the ${album} album`}
      />

      <p className="mb-6">
        <Link
          href={backHref}
          className="font-mono text-sm text-purple hover:text-pink"
        >
          ← back to /{album}
        </Link>
      </p>

      <div className="border border-purple/30 bg-surface/60 p-2 inline-block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={photo}
          className="max-w-full max-h-[80vh] object-contain block"
        />
      </div>

      <p className="mt-4 font-pixel text-base text-text-muted">
        {photo} &nbsp;·&nbsp; <a href={src} className="text-purple hover:text-pink">open original →</a>
      </p>
    </>
  );
}
