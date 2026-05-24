/* ─────────────────────────────────────────────────────────────────────────────
 * Featured videos — re-exports featured-videos.json with TypeScript types.
 *
 * THE DATA LIVES IN featured-videos.json. To add/edit/remove:
 *   - hand-edit:  src/data/featured-videos.json
 *   - or use:     pnpm tau video add | list | edit | delete
 *
 * /videos shows the first FEATURED_LIMIT entries; the rest spill into
 * /videos/archive.
 * ───────────────────────────────────────────────────────────────────────────── */

import data from "./featured-videos.json";

export type Featured = {
  title: string;
  url: string;
  note: string;
};

export const FEATURED_LIMIT = 5;
export const FEATURED: Featured[] = data as Featured[];
