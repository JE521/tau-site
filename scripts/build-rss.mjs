#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/build-rss.mjs
 *
 * Postbuild step: reads src/data/posts.json, writes out/feed.xml — a plain
 * RSS 2.0 feed of every "screaming into the void" post.
 *
 * The feed sits next to the rest of the static site, so nginx serves it
 * from /feed.xml without any special config. RSS readers pick it up via
 * the <link rel="alternate" ...> hint and the visible "RSS feed" link in
 * the footer.
 *
 * Configurable: set SITE_URL env if your production URL ever changes.
 * ───────────────────────────────────────────────────────────────────────────── */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const POSTS_FILE = join(ROOT, "src", "data", "posts.json");
const OUT_DIR    = join(ROOT, "out");
const OUT_FILE   = join(OUT_DIR, "feed.xml");

const SITE_URL = (process.env.SITE_URL || "https://tau.htcusainc.info").replace(/\/$/, "");
const FEED_URL = `${SITE_URL}/feed.xml`;

/* XML-escape just enough to be safe for the fields we use. */
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* Convert an ISO date string to RFC-822 (what RSS 2.0 wants). */
function rfc822(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return new Date().toUTCString();
  return d.toUTCString();
}

if (!existsSync(POSTS_FILE)) {
  console.warn(`[rss] no posts.json at ${POSTS_FILE} — skipping`);
  process.exit(0);
}
if (!existsSync(OUT_DIR)) {
  console.warn(`[rss] no out/ directory yet — did \`next build\` run? skipping`);
  process.exit(0);
}

const posts = JSON.parse(readFileSync(POSTS_FILE, "utf8"));
const now   = new Date().toUTCString();

const items = posts.map((p) => {
  const link = `${SITE_URL}/#${p.id}`;
  // For description: wrap body in CDATA so we don't have to escape every
  // angle bracket. Replace blank-line paragraph breaks with <p> tags so
  // feed readers render the paragraphs sensibly.
  const htmlBody = p.body
    .split(/\n\n+/)
    .map((para) => `<p>${esc(para).replace(/\n/g, "<br/>")}</p>`)
    .join("");
  return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">tau-post-${esc(p.id)}</guid>
      <pubDate>${rfc822(p.iso)}</pubDate>
      <description><![CDATA[${htmlBody}]]></description>
${(p.tags || []).map((t) => `      <category>${esc(t)}</category>`).join("\n")}
    </item>`;
}).join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>τ — screaming into the void</title>
    <link>${esc(SITE_URL + "/")}</link>
    <description>tau's personal feed. hardware, self hosting, yap, interests.</description>
    <language>en-us</language>
    <lastBuildDate>${now}</lastBuildDate>
    <generator>tau-site build</generator>
    <atom:link href="${esc(FEED_URL)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, xml);
console.log(`[rss] ${posts.length} posts → ${OUT_FILE}`);
