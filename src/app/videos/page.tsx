/* /videos — featured recommendations + channels i like + RSS aggregator. */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import youtubeFeedJson from "@/data/youtube-feed.json";
import { FEATURED, FEATURED_LIMIT } from "@/data/featured-videos";
import { CHANNELS } from "@/data/channels";

export const metadata = { title: "/videos — τ" };

/* The feed is regenerated at build time by scripts/fetch-feeds.mjs. When the
 * channels list is empty, the entries array is also empty —
 * TypeScript would infer never[], which breaks `.map`. Tell it the shape. */
type FeedEntry = {
  title: string;
  published: string;
  url: string;
  thumbnail: string;
  channel: string;
};
const youtubeFeed = youtubeFeedJson as {
  generated: string;
  entries: FeedEntry[];
};

export default function Videos() {
  const recent   = youtubeFeed.entries.slice(0, 6);
  const featured = FEATURED.slice(0, FEATURED_LIMIT);
  const hasMore  = FEATURED.length > FEATURED_LIMIT;

  return (
    <>
      <PageHeader
        path="~/videos"
        title="things i recommend."
        blurb="these are videos that i liked, and i think you might like too."
      />

      {/* featured */}
      <section className="mb-12">
        <h2 className="font-mono font-bold text-2xl text-pink mb-4">
          <span className="text-text-muted">›</span> featured
        </h2>
        <ul className="space-y-3">
          {featured.map((v) => (
            <li
              key={v.url + v.title}
              className="border border-purple/30 bg-surface/60 p-4 hover:border-pink/60 transition-colors"
            >
              <a
                href={v.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-bold text-lg text-text hover:text-pink"
              >
                ▸ {v.title}
              </a>
              <p className="mt-1 text-sm text-text/80">{v.note}</p>
            </li>
          ))}
        </ul>
        {hasMore && (
          <p className="mt-4 text-right">
            <Link href="/videos/archive" className="font-mono text-sm text-purple hover:text-pink">
              view full archive ({FEATURED.length - FEATURED_LIMIT} more) →
            </Link>
          </p>
        )}
      </section>

      {/* channels i like */}
      <section className="mb-12">
        <h2 className="font-mono font-bold text-2xl text-pink mb-4">
          <span className="text-text-muted">›</span> channels i like
        </h2>
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-2 font-mono text-sm">
          {CHANNELS.map((c) => {
            const inner = (
              <>
                <span>{c.name}</span>
                {!c.id && (
                  <span className="ml-1 text-text-muted text-xs">(no rss yet)</span>
                )}
                {c.url && (
                  <span aria-hidden className="ml-1 text-text-muted text-xs">↗</span>
                )}
              </>
            );
            return c.url ? (
              <li key={c.name}>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-3 py-2 border border-purple/30 text-text/90 hover:border-pink/60 hover:text-pink transition-colors"
                >
                  {inner}
                </a>
              </li>
            ) : (
              <li
                key={c.name}
                className="px-3 py-2 border border-purple/30 text-text-muted"
              >
                {inner}
              </li>
            );
          })}
        </ul>
      </section>

      {/* RSS aggregator widget */}
      <section>
        <h2 className="font-mono font-bold text-2xl text-pink mb-4">
          <span className="text-text-muted">›</span> from those channels, recently
        </h2>
        {recent.length === 0 ? (
          <p className="text-text-muted font-mono text-sm border border-purple/20 p-4">
            no feed entries yet. add channel IDs in{" "}
            <span className="text-purple">scripts/fetch-feeds.mjs</span>, then run{" "}
            <span className="text-purple">pnpm build</span> — they&rsquo;ll show up here.
          </p>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recent.map((e) => (
              <li key={e.url} className="border border-purple/30 bg-surface/60 p-3">
                <a
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sm text-text hover:text-pink line-clamp-2"
                >
                  {e.title}
                </a>
                <p className="mt-1 text-xs text-text-muted">{e.channel}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
