/* ─────────────────────────────────────────────────────────────────────────────
 * Site-wide updates feed.
 *
 * The home page's "updates.log" panel is auto-populated by this module. Every
 * data source (posts, projects, eventually gallery uploads / music tracks)
 * contributes events to a single sorted timeline.
 *
 * Why it's done this way:
 *   - Add a post in src/data/posts.ts → it shows up on the home updates feed
 *     automatically. No second place to remember to edit.
 *   - Same for src/data/projects.ts. The project's `updated` field is what
 *     ranks it in the feed.
 *   - When you add new content types (gallery, music), wire them in here in
 *     ONE place by calling `pushEvents` with whatever shape suits them.
 *
 * To extend:
 *   1. Add an entry to the events array below for your new data source.
 *   2. Each event is { iso, date, summary, href }.
 *      - iso     — machine date for sorting
 *      - date    — display date (YYYY-MM-DD)
 *      - summary — human sentence ("new project: fpga audio synth")
 *      - href    — where the user goes when they click it
 * ───────────────────────────────────────────────────────────────────────────── */

import { POSTS } from "@/data/posts";
import { PROJECTS } from "@/data/projects";

export type FeedEvent = {
  iso: string;
  date: string;
  summary: string;
  href: string;
};

/** Pull the most recent N events across the whole site. */
export function getRecentEvents(limit = 5): FeedEvent[] {
  const events: FeedEvent[] = [];

  // posts → "new post: <title>"
  for (const p of POSTS) {
    events.push({
      iso: p.iso,
      date: p.iso.slice(0, 10),
      summary: `wrote — ${p.title}`,
      href: `/#${p.id}`,
    });
  }

  // projects → "started/updated: <name>" (we just say "updated:" for simplicity)
  for (const proj of PROJECTS) {
    const verb =
      proj.status === "complete" ? "finished"     :
      proj.status === "shelved"  ? "shelved"      :
      proj.status === "planned"  ? "planning"     :
                                   "working on";
    events.push({
      iso: proj.updated,
      date: proj.updated.slice(0, 10),
      summary: `${verb} — ${proj.name}`,
      href: `/projects#${proj.id}`,
    });
  }

  // newest first
  events.sort((a, b) => (a.iso < b.iso ? 1 : -1));

  return events.slice(0, limit);
}
