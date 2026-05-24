/* Socials — data lives in socials.json. Edit there directly or use:
 *   pnpm tau social add <label> <handle> <url> <icon>
 *   pnpm tau social remove <label>
 *
 * The `icon` field must match a key in src/components/SocialIcon.tsx.
 * Available: github, mastodon, bandcamp, matrix, email, rss, discord,
 * youtube, soundcloud, globe.
 */

import data from "./socials.json";
import type { IconKey } from "@/components/SocialIcon";

export type Social = {
  label: string;
  handle: string;
  url: string;
  icon: IconKey;
};

export const SOCIALS: Social[] = data as Social[];
