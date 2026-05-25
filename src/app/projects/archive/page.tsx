/* /projects/archive — every project, all statuses. */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { sortedProjects, type Project, type ProjectStatus } from "@/data/projects";
import { ProjectCard } from "@/components/ProjectCard";

export const metadata = { title: "/projects/archive — τ" };

const GROUP_ORDER: ProjectStatus[] = ["in-progress", "backlog", "complete", "shelved"];
const GROUP_LABEL: Record<ProjectStatus, string> = {
  "in-progress": "in progress",
  backlog:       "backlog",
  complete:      "complete",
  shelved:       "shelved",
};

export default function ProjectsArchive() {
  const sorted = sortedProjects();
  const groups = new Map<ProjectStatus, Project[]>();
  for (const status of GROUP_ORDER) groups.set(status, []);
  for (const p of sorted) groups.get(p.status)!.push(p);

  return (
    <>
      <PageHeader
        path="~/projects/archive"
        title="every project."
        blurb="the long list. completed, shelved, in flight."
      />

      <p className="mb-8">
        <Link
          href="/projects"
          className="font-mono text-sm text-purple hover:text-pink"
        >
          ← back to current projects
        </Link>
      </p>

      <div className="space-y-12">
        {GROUP_ORDER.map((status) => {
          const items = groups.get(status)!;
          if (items.length === 0) return null;
          return (
            <section key={status}>
              <h2 className="font-mono font-bold text-2xl text-pink mb-4">
                <span className="text-text-muted">›</span> {GROUP_LABEL[status]}
                <span className="text-text-muted text-base font-normal ml-2">
                  ({items.length})
                </span>
              </h2>
              <ul className="space-y-6">
                {items.map((p) => (
                  <li key={p.id}>
                    <ProjectCard project={p} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
