/* ─────────────────────────────────────────────────────────────────────────────
 * PostArchive — renders one page of posts plus a small pager.
 *
 * Used by /void (page 1) and /void/p/[n] (pages 2..N). The pager links
 * forward / backward / by page number. It's intentionally simple — when the
 * archive grows past ~10 pages we can add a "..." collapse, but for now a
 * linear row of numbers reads well.
 * ───────────────────────────────────────────────────────────────────────────── */

import Link from "next/link";
import { POSTS } from "@/data/posts";

/* Tune this if posts pile up: smaller = more pages, longer pager row. */
export const POSTS_PER_PAGE = 4;

export function PostArchive({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  const start = (page - 1) * POSTS_PER_PAGE;
  const slice = POSTS.slice(start, start + POSTS_PER_PAGE);

  return (
    <>
      <ol className="space-y-8">
        {slice.map((p) => (
          <li
            key={p.id}
            className="border-l-2 border-purple/60 pl-6 relative"
          >
            <span
              aria-hidden
              className="absolute -left-[7px] top-2 w-3 h-3 rounded-full bg-pink shadow-glow-pink"
            />
            <time
              dateTime={p.iso}
              className="font-pixel text-lg text-cyan tabular-nums"
            >
              {p.date}
            </time>
            <h3 className="font-mono font-bold text-xl mt-1 mb-2">
              <Link
                href={`/#${p.id}`}
                className="text-text hover:text-pink transition-colors"
              >
                {p.title}
              </Link>
            </h3>
            <p className="text-text/85 leading-relaxed line-clamp-3">{p.body}</p>
            <ul className="mt-3 flex flex-wrap gap-2 font-mono text-xs">
              {p.tags.map((t) => (
                <li
                  key={t}
                  className="px-2 py-0.5 border border-purple/40 text-text-muted"
                >
                  #{t}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <Pager page={page} totalPages={totalPages} />
    </>
  );
}

function Pager({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;

  const hrefFor = (n: number) => (n === 1 ? "/void" : `/void/p/${n}`);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav
      aria-label="post archive pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-2 font-mono text-sm"
    >
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="px-3 py-1 border border-purple/40 hover:border-pink hover:text-pink transition-colors"
        >
          ← prev
        </Link>
      ) : (
        <span className="px-3 py-1 border border-purple/20 text-text-muted/60 cursor-default">
          ← prev
        </span>
      )}

      {pages.map((n) =>
        n === page ? (
          <span
            key={n}
            aria-current="page"
            className="px-3 py-1 border border-pink text-pink"
          >
            {n}
          </span>
        ) : (
          <Link
            key={n}
            href={hrefFor(n)}
            className="px-3 py-1 border border-purple/40 hover:border-pink hover:text-pink transition-colors"
          >
            {n}
          </Link>
        )
      )}

      {page < totalPages ? (
        <Link
          href={hrefFor(page + 1)}
          className="px-3 py-1 border border-purple/40 hover:border-pink hover:text-pink transition-colors"
        >
          next →
        </Link>
      ) : (
        <span className="px-3 py-1 border border-purple/20 text-text-muted/60 cursor-default">
          next →
        </span>
      )}
    </nav>
  );
}
