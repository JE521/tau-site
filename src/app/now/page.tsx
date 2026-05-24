/* /now — "what i'm up to lately"
 *
 * Sections come from src/data/now.json. Edit there or run:
 *   pnpm tau now edit
 *
 * The "last touched" line is auto-stamped from now.json's mtime, so any
 * edit to the data file updates the date automatically.
 */

import { PageHeader } from "@/components/PageHeader";
import { NOW_SECTIONS } from "@/data/now";
import { getMtime, formatMtime } from "@/lib/mtime";

export const metadata = { title: "/now — τ" };

export default function Now() {
  // mtime of the data file, not this page — so editing the JSON updates
  // the timestamp without me having to touch the React file.
  const lastTouched = formatMtime(getMtime("src/data/now.json"));

  return (
    <>
      <PageHeader
        path="~/now"
        title="what i'm up to."
        blurb="snapshot of the present. inspired by nownownow.com — auto-stamped with the date i last touched this page."
      />

      <div className="space-y-8">
        {NOW_SECTIONS.map((s) => (
          <section key={s.heading}>
            <h2 className="font-mono font-bold text-xl text-pink mb-3">
              <span className="text-text-muted">›</span> {s.heading}
            </h2>
            <ul className="space-y-2 pl-4 border-l border-purple/40">
              {s.lines.map((line, i) => (
                <li key={i} className="text-text/90 leading-relaxed">{line}</li>
              ))}
            </ul>
          </section>
        ))}

        <p className="font-pixel text-base text-text-muted pt-6 border-t border-purple/20">
          last touched: <span className="text-cyan">{lastTouched}</span>
        </p>
      </div>
    </>
  );
}
