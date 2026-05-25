/* /projects/[id] — detail page for a single project.
 *
 * One static page per project at build time, generated from the PROJECTS
 * array in src/data/projects.ts. Add a new project → its detail page appears
 * automatically.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { PROJECTS, getProject, type ProjectStatus } from "@/data/projects";

const STATUS_STYLE: Record<ProjectStatus, string> = {
  "in-progress": "text-pink border-pink",
  complete:     "text-cyan border-cyan",
  shelved:      "text-text-muted border-text-muted",
  backlog:      "text-purple border-purple",
};

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = getProject(id);
  return { title: p ? `${p.name} — τ` : "project — τ" };
}

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = getProject(id);
  if (!p) notFound();

  return (
    <>
      <PageHeader
        path={`~/projects/${p.id}`}
        title={p.name}
        blurb={p.blurb}
      />

      <p className="mb-8">
        <Link href="/projects" className="font-mono text-sm text-purple hover:text-pink">
          ← back to projects
        </Link>
      </p>

      {/* status + progress meta card */}
      <div className="mb-8 border border-purple/30 bg-surface/60 p-4 flex flex-wrap items-center gap-4">
        <span
          className={[
            "font-pixel text-base px-2 py-0.5 border uppercase",
            STATUS_STYLE[p.status],
          ].join(" ")}
        >
          {p.status}
        </span>
        <div className="flex-1 min-w-[12rem] flex items-center gap-3 font-mono text-xs text-text-muted">
          <span className="tabular-nums">{String(p.progress).padStart(3, " ")}%</span>
          <div className="flex-1 h-3 bg-void border border-purple/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple to-pink"
              style={{ width: `${p.progress}%` }}
            />
          </div>
        </div>
        <span className="font-pixel text-base text-text-muted">
          updated: <span className="text-cyan">{p.updated.slice(0, 10)}</span>
        </span>
      </div>

      {/* long-form body */}
      <div className="space-y-4 text-text/90 leading-relaxed max-w-3xl">
        {p.body.split("\n\n").map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {/* external links */}
      {p.links && p.links.length > 0 && (
        <section className="mt-10">
          <h2 className="font-mono font-bold text-xl text-pink mb-3">
            <span className="text-text-muted">›</span> links
          </h2>
          <ul className="space-y-1">
            {p.links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-text hover:text-pink hover:underline underline-offset-4"
                >
                  → {l.label} <span aria-hidden className="text-text-muted">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* tags */}
      <ul className="mt-10 flex flex-wrap gap-2 font-mono text-xs">
        {p.tags.map((t) => (
          <li key={t} className="px-2 py-0.5 border border-purple/40 text-text-muted">
            #{t}
          </li>
        ))}
      </ul>
    </>
  );
}
