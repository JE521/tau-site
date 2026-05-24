/* /projects — landing page. Prioritizes in-progress. Older / completed /
 * shelved projects spill to /projects/archive so the landing stays scannable.
 */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { PROJECTS, sortedProjects } from "@/data/projects";
import { ProjectCard } from "@/components/ProjectCard";

export const metadata = { title: "/projects — τ" };

/* How many active projects to surface on the landing page. */
const ACTIVE_LIMIT = 6;

export default function Projects() {
  const sorted = sortedProjects();
  const active = sorted.filter(
    (p) => p.status === "in-progress" || p.status === "planned"
  ).slice(0, ACTIVE_LIMIT);
  const hasMore = sorted.length > active.length;

  return (
    <>
      <PageHeader
        path="~/projects"
        title="things i am making."
        blurb="in-progress at the top. completed and shelved work lives in the archive."
      />

      <ul className="space-y-6">
        {active.map((p) => (
          <li key={p.id}>
            <ProjectCard project={p} />
          </li>
        ))}
        {active.length === 0 && (
          <li className="text-text-muted italic font-mono">
            nothing in flight. check the archive.
          </li>
        )}
      </ul>

      {hasMore && (
        <p className="mt-8 text-right">
          <Link
            href="/projects/archive"
            className="font-mono text-sm text-purple hover:text-pink"
          >
            view full archive →
          </Link>
        </p>
      )}

      <p className="mt-12 text-xs font-mono text-text-muted text-right">
        {PROJECTS.length} total projects tracked
      </p>
    </>
  );
}
