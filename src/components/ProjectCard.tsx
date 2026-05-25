/* ─────────────────────────────────────────────────────────────────────────────
 * ProjectCard — one project on /projects and /projects/archive.
 *
 * The card itself is a Link to /projects/[id] (the detail page) via a
 * dedicated "read more →" affordance at the bottom. The card body is a
 * regular div so the external link chips can be separate <a> tags (HTML
 * doesn't allow nested anchors).
 *
 * Each entry in `project.links` (managed via `tau project link add`) becomes
 * a chip you can click to go straight to the repo / demo / docs / whatever.
 * ───────────────────────────────────────────────────────────────────────────── */

import Link from "next/link";
import type { Project, ProjectStatus } from "@/data/projects";

const STATUS_STYLE: Record<ProjectStatus, string> = {
  "in-progress": "text-pink border-pink",
  complete:     "text-cyan border-cyan",
  shelved:      "text-text-muted border-text-muted",
  backlog:      "text-purple border-purple",
};

export function ProjectCard({ project: p }: { project: Project }) {
  const links = p.links ?? [];

  return (
    <article
      id={p.id}
      className="
        border border-purple/30 bg-surface/60 p-5
        hover:border-pink/60 transition-colors
      "
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-2">
        <h3 className="font-mono font-bold text-2xl text-text">{p.name}</h3>
        <span
          className={[
            "font-pixel text-base px-2 py-0.5 border uppercase",
            STATUS_STYLE[p.status],
          ].join(" ")}
        >
          {p.status}
        </span>
      </div>

      <p className="text-text/85 mb-4">{p.blurb}</p>

      {/* progress bar */}
      <div className="flex items-center gap-3 font-mono text-xs text-text-muted">
        <span className="tabular-nums">{String(p.progress).padStart(3, " ")}%</span>
        <div className="flex-1 h-3 bg-void border border-purple/40 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple to-pink"
            style={{ width: `${p.progress}%` }}
          />
        </div>
      </div>

      {/* external link chips — each goes straight to that destination */}
      {links.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="
                  inline-flex items-center gap-1
                  px-3 py-1 font-mono text-xs
                  border border-pink/60 text-pink
                  hover:bg-pink hover:text-void hover:shadow-glow-pink
                  transition-all
                "
              >
                {l.label}
                <span aria-hidden className="opacity-70">↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-2 font-mono text-xs">
          {p.tags.map((t) => (
            <li key={t} className="px-2 py-0.5 border border-purple/40 text-text-muted">
              #{t}
            </li>
          ))}
        </ul>
        {/* "read more" is the only thing that goes to the detail page */}
        <Link
          href={`/projects/${p.id}`}
          className="font-pixel text-base text-text-muted hover:text-pink transition-colors"
        >
          read more →
        </Link>
      </div>
    </article>
  );
}
