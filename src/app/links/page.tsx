/* /links — outbound links + 88×31 button wall.
 *
 * Groups live in src/data/links.json. Buttons live in src/data/buttons.json
 * with the GIFs themselves in public/blinkies/.
 */

import { PageHeader } from "@/components/PageHeader";
import { LINK_GROUPS } from "@/data/links";
import buttons from "@/data/buttons.json";

export const metadata = { title: "/links — τ" };

export default function Links() {
  return (
    <>
      <PageHeader
        path="~/links"
        title="the directory."
        blurb="part webring, part bookmark dump. follow these threads."
      />

      <div className="space-y-10">
        {LINK_GROUPS.map((g) => (
          <section key={g.heading}>
            <h2 className="font-mono font-bold text-xl text-pink mb-3">
              <span className="text-text-muted">›</span> {g.heading}
            </h2>
            <ul className="space-y-2">
              {g.items.map((i) => (
                <li key={i.url}>
                  <a
                    href={i.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-text hover:text-pink hover:underline underline-offset-4"
                  >
                    → {i.label}
                  </a>
                  {i.note && <span className="text-text-muted text-sm"> &middot; {i.note}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}

        {/* 88×31 button wall */}
        <section>
          <h2 className="font-mono font-bold text-xl text-pink mb-3">
            <span className="text-text-muted">›</span> site buttons
          </h2>

          <div className="text-text/85 text-sm space-y-2 mb-4 border-l-2 border-purple/40 pl-4">
            <p>
              <span className="text-pink font-bold">what is this?</span> tiny
              graphic badges (always exactly 88×31 pixels — a convention from the
              90s that nobody felt like changing) that link to other people&rsquo;s
              websites. think of them as little business cards for personal sites.
            </p>
            <p>
              the idea: you make a button for your site, other people who like
              your site put it on theirs and link back to you. it&rsquo;s the
              webring tradition, without the formal ring.
            </p>
            <p>
              <span className="text-text-muted">to use this:</span> drop 88×31
              GIFs into <span className="text-purple">/public/blinkies/</span>{" "}
              and list them in{" "}
              <span className="text-purple">src/data/buttons.json</span>.
            </p>
          </div>

          <ul className="flex flex-wrap gap-2 p-3 border border-purple/30 bg-surface/40">
            {buttons.map((b) => (
              <li key={b.url}>
                <a
                  href={b.url}
                  title={b.alt}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={b.image}
                    alt={b.alt}
                    width={88}
                    height={31}
                    className="border border-purple/40 hover:border-pink transition-colors"
                    style={{ imageRendering: "pixelated" }}
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
