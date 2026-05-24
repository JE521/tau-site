/* /videos/archive — every featured video. */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { FEATURED, FEATURED_LIMIT } from "@/data/featured-videos";

export const metadata = { title: "/videos/archive — τ" };

export default function VideosArchive() {
  return (
    <>
      <PageHeader
        path="~/videos/archive"
        title="every video, ever."
        blurb={`all ${FEATURED.length} videos i've recommended. the landing page shows the first ${FEATURED_LIMIT}, this is the full list.`}
      />

      <p className="mb-8">
        <Link href="/videos" className="font-mono text-sm text-purple hover:text-pink">
          ← back to /videos
        </Link>
      </p>

      <ol className="space-y-3">
        {FEATURED.map((v, i) => {
          // mark which ones spilled past the landing-page cap
          const isSpillover = i >= FEATURED_LIMIT;
          return (
            <li
              key={v.url + v.title}
              className={[
                "border bg-surface/60 p-4 transition-colors",
                isSpillover
                  ? "border-pink/50 hover:border-pink"
                  : "border-purple/30 hover:border-pink/60",
              ].join(" ")}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-pixel text-base text-text-muted tabular-nums">
                  #{String(i + 1).padStart(2, "0")}
                </span>
                <a href={v.url} className="font-mono font-bold text-lg text-text hover:text-pink">
                  ▸ {v.title}
                </a>
              </div>
              <p className="mt-1 ml-10 text-sm text-text/80">{v.note}</p>
            </li>
          );
        })}
      </ol>
    </>
  );
}
