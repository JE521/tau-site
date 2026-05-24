/* /entertainment — Shows, Games, Books (manga lives under Books), Movies.
 *
 * Data lives in src/data/entertainment.json. Edit there or run:
 *   pnpm tau watching add shows currently "vinland saga"
 *   pnpm tau watching remove games favorites "..."
 */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ENTERTAINMENT, SECTION_ORDER, type Bucket } from "@/data/entertainment";

export const metadata = { title: "/entertainment — τ" };

/* Only currently/favorites/backlog show on this page. The "completed" bucket
 * (also in the data) lives on /entertainment/archive — it's the long ledger
 * separate from active state. */
const BUCKETS: Bucket[] = ["currently", "favorites", "backlog"];

export default function Entertainment() {
  return (
    <>
      <PageHeader
        path="~/entertainment"
        title="things i consume."
        blurb="my watchlist. stuff i'm currently consuming and my list of stuff i've consumed."
      />

      <div className="space-y-12">
        {SECTION_ORDER.map((s) => {
          const data = ENTERTAINMENT[s.id];
          return (
            <section key={s.id} aria-labelledby={s.id}>
              <h2 id={s.id} className="font-mono font-bold text-2xl text-pink mb-4">
                <span className="text-text-muted">›</span> {s.label}
              </h2>

              <div className="grid md:grid-cols-3 gap-4">
                {BUCKETS.map((b) => (
                  <BucketCard key={b} label={b} items={data[b]} />
                ))}
              </div>
            </section>
          );
        })}

        <p className="text-right">
          <Link href="/entertainment/archive" className="font-mono text-sm text-purple hover:text-pink">
            view completed →
          </Link>
        </p>
      </div>
    </>
  );
}

function BucketCard({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="border border-purple/30 bg-surface/60">
      <div className="px-3 py-1.5 border-b border-purple/30 bg-surface-2/80 font-pixel text-base text-cyan uppercase tracking-wide">
        {label}
      </div>
      <ul className="px-4 py-3 space-y-1 text-sm text-text/90">
        {items.length === 0
          ? <li className="text-text-muted italic">empty</li>
          : items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    </div>
  );
}
