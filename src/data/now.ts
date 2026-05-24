/* /now sections — data lives in now.json. Edit there directly or use the CLI:
 *   pnpm tau now edit
 */

import data from "./now.json";

export type NowSection = { heading: string; lines: string[] };
export const NOW_SECTIONS: NowSection[] = data as NowSection[];
