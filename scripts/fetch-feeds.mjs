#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/fetch-feeds.mjs
 *
 * Runs as a `prebuild` step. Reads src/data/channels.json, fetches each
 * YouTube channel's RSS feed, and writes a compact JSON blob to
 * src/data/youtube-feed.json which /videos imports at build time.
 *
 * If the network is unavailable or any feed 404s, we still write an empty
 * file so the build doesn't break. Dependency-free — uses node's built-in
 * fetch + a small regex parser.
 *
 * To add channels: `pnpm tau channel add UCxxx "Channel Name"` or hand-edit
 * src/data/channels.json. Channels with an empty `id` are ignored (they
 * still appear in the "channels i like" list on /videos, just not in RSS).
 * ───────────────────────────────────────────────────────────────────────────── */

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const OUT  = join(ROOT, "src", "data", "youtube-feed.json");
const CHANNELS_FILE = join(ROOT, "src", "data", "channels.json");

function loadChannels() {
  try {
    const raw  = readFileSync(CHANNELS_FILE, "utf8");
    const data = JSON.parse(raw);
    // Only channels with an `id` contribute to the RSS feed. `url` is for
    // making the name clickable on /videos — separate concern.
    return (data.channels ?? []).filter((c) => c.id && c.id.trim());
  } catch (e) {
    console.warn(`[feeds] couldn't read channels.json:`, e.message);
    return [];
  }
}

const FEED_URL = (id) =>
  `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`;

/** Tiny regex-based parser. RSS XML is forgiving enough for this. */
function parseEntries(xml, channelName) {
  const entries = [];
  const re = /<entry>([\s\S]*?)<\/entry>/g;
  let m;
  while ((m = re.exec(xml)) && entries.length < 10) {
    const block = m[1];
    const get = (tag) => {
      const r = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`).exec(block);
      return r ? r[1].trim() : "";
    };
    const linkMatch  = /<link[^>]*href="([^"]+)"/.exec(block);
    const thumbMatch = /<media:thumbnail[^>]*url="([^"]+)"/.exec(block);
    entries.push({
      title:     get("title").replace(/&amp;/g, "&"),
      published: get("published"),
      url:       linkMatch ? linkMatch[1] : "",
      thumbnail: thumbMatch ? thumbMatch[1] : "",
      channel:   channelName,
    });
  }
  return entries;
}

async function fetchOne({ id, name }) {
  try {
    const res = await fetch(FEED_URL(id), {
      headers: { "user-agent": "tau-site-builder" },
    });
    if (!res.ok) {
      console.warn(`[feeds] ${name} (${id}) → HTTP ${res.status}`);
      return [];
    }
    const xml = await res.text();
    return parseEntries(xml, name);
  } catch (e) {
    console.warn(`[feeds] ${name} (${id}) failed:`, e.message);
    return [];
  }
}

const channels = loadChannels();
const all = (await Promise.all(channels.map(fetchOne))).flat();
all.sort((a, b) => (a.published < b.published ? 1 : -1));

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify(
    { generated: new Date().toISOString(), entries: all },
    null,
    2
  )
);
console.log(`[feeds] ${channels.length} channels → ${all.length} entries → ${OUT}`);
