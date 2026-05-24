/* ─────────────────────────────────────────────────────────────────────────────
 * Projects — re-exports projects.json with TypeScript types.
 *
 * THE DATA LIVES IN projects.json. To add/edit/remove a project:
 *   - hand-edit:  src/data/projects.json
 *   - or use:     pnpm tau project add | edit | status | progress | delete
 * ───────────────────────────────────────────────────────────────────────────── */

import data from "./projects.json";

export type ProjectStatus = "in-progress" | "complete" | "shelved" | "planned";

export type ProjectLink = { label: string; url: string };

export type Project = {
  id: string;
  name: string;
  blurb: string;
  status: ProjectStatus;
  progress: number;
  tags: string[];
  updated: string;
  body: string;
  links?: ProjectLink[];
};

export const PROJECTS: Project[] = data as Project[];

/* Ordering used on the /projects landing page. In-progress first, then
 * planned, complete, shelved. Within a group, most recently updated first. */
const STATUS_PRIORITY: Record<ProjectStatus, number> = {
  "in-progress": 0,
  planned:      1,
  complete:     2,
  shelved:      3,
};

export function sortedProjects(projects: Project[] = PROJECTS): Project[] {
  return [...projects].sort((a, b) => {
    const sa = STATUS_PRIORITY[a.status];
    const sb = STATUS_PRIORITY[b.status];
    if (sa !== sb) return sa - sb;
    return a.updated < b.updated ? 1 : -1;
  });
}

export function getProject(id: string): Project | undefined {
  return PROJECTS.find((p) => p.id === id);
}
