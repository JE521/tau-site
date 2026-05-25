/* /projects — landing page.
 *
 * Two visible sections, each capped so the page stays scannable:
 *   1. In Progress  — actively working on it (status === "in-progress")
 *   2. Backlog      — planned, not started yet (status === "backlog")
 *
 * Older completed / shelved work spills to /projects/archive.
 */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { PROJECTS, sortedProjects, type Project } from "@/data/projects";
import { ProjectCard } from "@/components/ProjectCard";

export const metadata = { title: "/projects \u2014 \u03c4" };

/* How many projects per section to surface on the landing page. */
const SECTION_LIMIT = 6;

export default function Projects() {
  const sorted     = sortedProjects();
  const inProgress = sorted.filter((p) => p.status === "in-progress").slice(0, SECTION_LIMIT);
  const backlog    = sorted.filter((p) => p.status === "backlog").slice(0, SECTION_LIMIT);

  const surfaced = inProgress.length + backlog.length;
  const hasArchive = sorted.length > surfaced;

  return (
    <>
      <PageHeader
        path="~/projects"
        title="things i am making."
        blurb="in-progress up top, backlog below. completed and shelved work lives in the archive."
      />

      <Section
        title="// in progress"
        empty="nothing in flight right now."
        projects={inProgress}
      />

      <Section
        title="// backlog"
        empty="backlog is empty. add one with: tau project backlog <name>"
        projects={backlog}
      />

      {hasArchive && (
        <p className="mt-8 text-right">
          <Link
            href="/projects/archive"
            className="font-mono text-sm text-purple hover:text-pink"
          >
            view full archive &rarr;
          </Link>
        </p>
      )}

      <p className="mt-12 text-xs font-mono text-text-muted text-right">
        {PROJECTS.length} total projects tracked
      </p>
    </>
  );
}

function Section({
  title,
  empty,
  projects,
}: {
  title: string;
  empty: string;
  projects: Project[];
}) {
  return (
    <section className="mb-12">
      <h2 className="font-mono text-pink text-lg uppercase tracking-wider mb-4">
        {title}
      </h2>
      {projects.length > 0 ? (
        <ul className="space-y-6">
          {projects.map((p) => (
            <li key={p.id}>
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-mono italic text-text-muted">{empty}</p>
      )}
    </section>
  );
}
