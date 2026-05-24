/* ─────────────────────────────────────────────────────────────────────────────
 * File-mtime helper.
 *
 * Returns the last-modified time of a file, relative to the project root.
 * Runs at build time only (this code is invoked from server components in a
 * statically-exported build, so it's evaluated once during `next build`).
 *
 * Why it exists:
 *   /now shows "last touched: <date>". When tau edits src/app/now/page.tsx
 *   and saves it, the file mtime changes, and the next build picks that up
 *   automatically — no manual date bumping.
 *
 * In dev (`next dev`), each request re-runs the component and re-reads the
 * mtime, so saving the file shows the new date on refresh.
 *
 * Note: when this site is checked into git and built on a CI runner, the
 * checkout step will probably reset mtimes to the clone time, which would
 * make every file look "edited just now." If/when that becomes a problem we
 * can swap this for a git-log lookup (`git log -1 --format=%cI -- <path>`).
 * For local builds and a self-hosted build, mtime works great.
 * ───────────────────────────────────────────────────────────────────────────── */

import { statSync } from "node:fs";
import { resolve } from "node:path";

/** Get the mtime of a project-relative file. Returns a Date.
 *
 * The /* turbopackIgnore: true *\/ hint tells the build tracer not to follow
 * this dynamic path — without it, Turbopack assumes we might read anywhere
 * in the project and warns about over-tracing.
 */
export function getMtime(projectRelativePath: string): Date {
  const abs = resolve(/* turbopackIgnore: true */ process.cwd(), projectRelativePath);
  return statSync(abs).mtime;
}

/** Pretty "last touched: 2026-05-23" — YYYY-MM-DD in UTC. */
export function formatMtime(date: Date): string {
  return date.toISOString().slice(0, 10);
}
