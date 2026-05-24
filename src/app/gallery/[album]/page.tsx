/* /gallery/[album] — single album view.
 *
 * Pages are statically generated for every album folder under public/images/,
 * plus the "all" virtual album which aggregates everything. Add a JPG to
 * public/images/projects/foo.jpg and after `next build`, /gallery/projects
 * shows it.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { SoonCard } from "@/components/SoonCard";
import { listAlbums, listPhotos, listAllPhotos } from "@/lib/photos";

/* Each tile is a Link to /gallery/<album>/<filename>. The "back to album"
 * link from the detail page comes back here, preserving which album the
 * user came from (works even for the virtual "all" route). */

const DEFAULT_ALBUMS = ["projects", "travel", "misc"];

export function generateStaticParams() {
  const set = new Set<string>(["all"]);
  for (const a of DEFAULT_ALBUMS) set.add(a);
  for (const a of listAlbums())   set.add(a);
  return Array.from(set).map((album) => ({ album }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ album: string }>;
}) {
  const { album } = await params;
  return { title: `/gallery/${album} — τ` };
}

export default async function AlbumPage({
  params,
}: {
  params: Promise<{ album: string }>;
}) {
  const { album } = await params;

  const known = new Set<string>(["all", ...DEFAULT_ALBUMS, ...listAlbums()]);
  if (!known.has(album)) notFound();

  const photos = album === "all" ? listAllPhotos() : listPhotos(album);

  return (
    <>
      <PageHeader
        path={`~/gallery/${album}`}
        title={`/${album}`}
        blurb={`${photos.length} photo${photos.length === 1 ? "" : "s"} in the ${album} album.`}
      />

      <p className="mb-6">
        <Link href="/gallery" className="font-mono text-sm text-purple hover:text-pink">
          ← back to all albums
        </Link>
      </p>

      {photos.length === 0 ? (
        <SoonCard editPath={`public/images/${album}/`}>
          <p>
            no photos in this album yet. drop JPGs / PNGs / GIFs into{" "}
            <span className="text-purple">public/images/{album}/</span> and run{" "}
            <span className="text-purple">pnpm build</span> — they&rsquo;ll appear here.
          </p>
        </SoonCard>
      ) : (
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {photos.map((p) => (
            <li key={`${p.album}-${p.filename}`}>
              <Link
                href={`/gallery/${album}/${p.filename}`}
                className="block border border-purple/30 bg-surface/60 p-1 hover:border-pink hover:shadow-glow-pink transition-all group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.src}
                  alt={p.filename}
                  loading="lazy"
                  className="w-full aspect-square object-cover block group-hover:opacity-90 transition-opacity"
                />
                <div className="px-1 py-0.5 flex items-center justify-between gap-2 font-pixel text-base">
                  <span className="text-text-muted group-hover:text-pink truncate transition-colors">
                    {p.filename}
                  </span>
                  {album === "all" && (
                    <span className="text-cyan">/{p.album}</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
