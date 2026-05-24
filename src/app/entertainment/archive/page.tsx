/* /entertainment/archive — flat view of everything you've completed, across
 * shows, games, books, and movies. Each medium's "completed" bucket gets
 * stitched together here, grouped by medium and labeled.
 */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ENTERTAINMENT, SECTION_ORDER } from "@/data/entertainment";

export const metadata = { title: "/entertainment/archive — τ" };

export default function EntertainmentArchive() {
  const total = SECTION_ORDER.reduce(
    (sum, s) => sum + ENTERTAINMENT[s.id].completed.length,
    0,
  );

  return (
    <>
      <PageHeader
        path="~/entertainment/archive"
        title="completed."
        blurb={`${total} thing${total === 1 ? "" : "s"} i've watched, played, or read all the way through.`}
      />

      <p className="mb-8">
        <Link href="/entertainment" className="font-mono text-sm text-purple hover:text-pink">
          ← back to currently / favorites / backlog
        </Link>
      </p>

      {total === 0 ? (
        <div className="border border-purple/30 bg-surface/60 p-6 text-text-muted italic font-mono">
          nothing completed yet. as you finish stuff, mark it with{" "}
          <span className="text-purple not-italic">pnpm tau watching move &lt;medium&gt; currently completed &quot;...&quot;</span>{" "}
          and it&rsquo;ll appear here.
        </div>
      ) : (
        <div className="space-y-10">
          {SECTION_ORDER.map((s) => {
            const items = ENTERTAINMENT[s.id].completed;
            if (items.length === 0) return null;
            return (
              <section key={s.id}>
                <h2 className="font-mono font-bold text-2xl text-pink mb-3">
                  <span className="text-text-muted">›</span> {s.label}
                  <span className="text-text-muted text-base font-normal ml-2">
                    ({items.length})
                  </span>
                </h2>
                <ul className="border border-purple/30 bg-surface/60 p-4 space-y-1">
                  {items.map((i) => (
                    <li key={i} className="text-text/90">{i}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
