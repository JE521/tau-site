/* ─────────────────────────────────────────────────────────────────────────────
 * Posts — re-exports the data from posts.json with TypeScript types.
 *
 * THE DATA LIVES IN posts.json. Don't edit this .ts file unless you're
 * changing the *type* of a post. To add/edit/remove a post:
 *   - hand-edit:  src/data/posts.json
 *   - or use:     pnpm tau post add | edit | delete
 *
 * Newest post first. Each entry:
 *   id     kebab-case, unique, used in URL fragments
 *   date   display string ("MMM D, YYYY · HH:MM")
 *   iso    machine date for sorting + RSS
 *   title  ~6 words
 *   body   prose, paragraphs separated by blank lines (\n\n)
 *   tags   lowercase strings
 *   mood   optional one-word vibe
 * ───────────────────────────────────────────────────────────────────────────── */

import data from "./posts.json";

export type Post = {
  id: string;
  date: string;
  iso: string;
  title: string;
  body: string;
  tags: string[];
  mood?: string;
};

export const POSTS: Post[] = data as Post[];
