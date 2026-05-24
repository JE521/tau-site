/* Entertainment data — lives in entertainment.json. Edit there or use the CLI:
 *   pnpm tau watching add shows currently "vinland saga"
 *   pnpm tau watching remove games favorites "the one i changed my mind on"
 *   pnpm tau watching list books backlog
 *
 * Four media (shows/games/books/movies) each with three buckets
 * (currently/favorites/backlog).
 */

import data from "./entertainment.json";

export type Bucket = "currently" | "favorites" | "backlog" | "completed";
export type Medium = "shows" | "games" | "books" | "movies";

export type MediumData = Record<Bucket, string[]>;
export type Entertainment = Record<Medium, MediumData>;

export const ENTERTAINMENT: Entertainment = data as Entertainment;

/* Display order on /entertainment landing — books last among "everyday" media,
 * then movies as its own section. Order matters; this is the source of truth. */
export const SECTION_ORDER: { id: Medium; label: string }[] = [
  { id: "shows",  label: "shows" },
  { id: "games",  label: "games" },
  { id: "books",  label: "books (incl. manga)" },
  { id: "movies", label: "movies" },
];
