/* YouTube channels on /videos.
 *
 * Data lives in channels.json. Each entry has:
 *   name — display label
 *   url? — link target (clicking the channel name opens this in a new tab)
 *   id?  — YouTube channel ID (UCxxxxxxxxxxxxx) used by the RSS aggregator
 *
 * `id` and `url` are independent. A channel with only `url` is clickable but
 * doesn't contribute to the RSS feed. A channel with only `id` shows up in
 * the list but the name isn't clickable. Best practice is to set both.
 *
 * To find a channel id:
 *   - view source on the channel page, search for "channelId"
 *   - or look at the URL: youtube.com/channel/UCxxx
 *   - @handles can't be used directly with the RSS endpoint
 *
 * Manage via:
 *   pnpm tau channel add "Big Clive" https://youtube.com/@bigclive UCabcd1234
 *   pnpm tau channel delete "Big Clive"
 */

import data from "./channels.json";

export type Channel = {
  name: string;
  url?: string;
  id?:  string;
};
export const CHANNELS: Channel[] = (data as { channels: Channel[] }).channels;
