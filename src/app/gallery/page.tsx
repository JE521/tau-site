/* /gallery — album index. Counts come from a live scan of public/images/. */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { listAlbums, listPhotos } from "@/lib/photos";

export const metadata = { title: "/gallery — τ" };

/* Albums that should always appear, even when empty. Other directories
 * under public/images/ also show up if they have photos in them. */
const DEFAULT_ALBUMS = ["projects", "travel", "misc"];

const BLURBS: Record<string, string> = {
  all:      "everything in one stream",
  projects: "build photos, schematics, scope traces",
  travel:   "places i went, in no particular order",
  misc:     "the bin nothing else fits in",
};

export default function Gallery() {
  // discover all on-disk albums, then union with the defaults
  const discovered = new Set(listAlbums());
  for (const a of DEFAULT_ALBUMS) discovered.add(a);
  const albums = Array.from(discovered).sort();

  const all = albums.reduce((sum, a) => sum + listPhotos(a).length, 0);

  return (
    <>
      <PageHeader
        path="~/gallery"
        title="pictures."
        blurb="pick an album. drop photos into /public/images/<album>/ and they appear here automatically."
      />

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* "all" tile */}
        <li>
          <Link
            href="/gallery/all"
            className="block border border-purple/30 bg-surface/60 p-5 hover:border-pink/60 hover:bg-surface-2/60 transition-colors"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-mono font-bold text-xl text-text">/all</h2>
              <span className="font-pixel text-base text-text-muted">{all} photos</span>
            </div>
            <p className="mt-1 text-sm text-text/80">{BLURBS.all}</p>
          </Link>
        </li>

        {albums.map((a) => {
          const count = listPhotos(a).length;
          return (
            <li key={a}>
              <Link
                href={`/gallery/${a}`}
                className="block border border-purple/30 bg-surface/60 p-5 hover:border-pink/60 hover:bg-surface-2/60 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-mono font-bold text-xl text-text">/{a}</h2>
                  <span className="font-pixel text-base text-text-muted">{count} photos</span>
                </div>
                <p className="mt-1 text-sm text-text/80">
                  {BLURBS[a] ?? "(no blurb yet — add one in src/app/gallery/page.tsx)"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
