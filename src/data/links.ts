/* /links groups — data lives in links.json. Edit there directly or use:
 *   pnpm tau link add <group> <label> <url> [note]
 *   pnpm tau link remove <group> <label>
 *   pnpm tau link group new <heading>
 *   pnpm tau link group remove <heading>
 */

import data from "./links.json";

export type LinkItem = { label: string; url: string; note?: string };
export type LinkGroup = { heading: string; items: LinkItem[] };
export const LINK_GROUPS: LinkGroup[] = data as LinkGroup[];
