/* ─────────────────────────────────────────────────────────────────────────────
 * guestbook-api/src/server.js
 *
 * Tiny Express service. Two routes:
 *   GET  /api/guestbook        → latest 100 entries (oldest filtered last)
 *   POST /api/guestbook        → { name, message, hp } → 201 on success
 *
 * Storage: SQLite file at $DB_PATH (defaults to ./data/guestbook.db),
 * mounted as a Docker volume in production so entries survive container
 * restarts.
 *
 * Spam protection layered defenses:
 *   1. Honeypot field `hp` — if it's anything non-empty, a bot filled it,
 *      drop silently with 201 so the bot thinks it succeeded.
 *   2. Rate limit — 3 POSTs per hour per IP via express-rate-limit.
 *   3. Profanity / spam wordlist filter — see PROFANITY below. Crude but
 *      good enough for v1; swap for a real list later if needed.
 *   4. Field length caps (name ≤ 64, message ≤ 1000) so a malicious payload
 *      can't bloat the DB.
 *   5. CORS allowlist — only the production domain + localhost dev origin
 *      can hit the API from a browser.
 *
 * This is intentionally a single file. If it grows past ~300 lines, split it.
 * ───────────────────────────────────────────────────────────────────────────── */

import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const PORT      = Number(process.env.PORT       || 3001);
const DB_PATH   = process.env.DB_PATH           || "./data/guestbook.db";
const ALLOW_ORIGINS = (process.env.CORS_ORIGINS ||
  "https://tau.htcusainc.info,http://localhost:3000"
).split(",").map((s) => s.trim()).filter(Boolean);

// ─── db setup ────────────────────────────────────────────────────────────────
mkdirSync(dirname(resolve(DB_PATH)), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS entries (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    message    TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    ip_hash    TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_entries_created_at ON entries(created_at DESC);
`);

const insertStmt = db.prepare(
  `INSERT INTO entries (name, message, ip_hash) VALUES (?, ?, ?)`
);
const recentStmt = db.prepare(
  `SELECT id, name, message, created_at FROM entries
   ORDER BY id DESC LIMIT ?`
);

// ─── helpers ─────────────────────────────────────────────────────────────────
/** Crude profanity / spam wordlist filter. Substring match, case-insensitive.
 *  Add words here as you discover them being abused. The list intentionally
 *  errs on the side of letting things through — a guestbook for friends
 *  doesn't need an aggressive filter. */
const PROFANITY = [
  "viagra", "cialis", "casino", "crypto airdrop", "click here to claim",
  "free bitcoin", "porn", "loan offer", "seo services",
];

function looksLikeSpam(text) {
  const t = text.toLowerCase();
  if (PROFANITY.some((w) => t.includes(w))) return true;
  // 4+ URLs in a single message is almost always spam
  const urls = (t.match(/https?:\/\//g) || []).length;
  if (urls >= 4) return true;
  return false;
}

/** Hash the IP so we don't store the raw address. */
async function hashIp(ip) {
  const enc = new TextEncoder().encode(ip + ":guestbook-salt");
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

// ─── app ─────────────────────────────────────────────────────────────────────
const app = express();
app.disable("x-powered-by");
// One reverse-proxy hop (Traefik) sits in front of us in production.
// Setting this to the literal number (not `true`) lets express-rate-limit
// trust the X-Forwarded-For from that one hop without opening the door
// to forged headers from arbitrary clients.
app.set("trust proxy", 1);

app.use(express.json({ limit: "16kb" }));

app.use(cors({
  origin(origin, cb) {
    // Allow requests with no origin (curl, server-to-server)
    if (!origin) return cb(null, true);
    if (ALLOW_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error("origin not allowed"));
  },
}));

const postLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 3,                  // 3 posts per IP per hour
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "too many posts. try again later." },
});

// ─── routes ──────────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/api/guestbook", (_req, res) => {
  const rows = recentStmt.all(100);
  res.json({ entries: rows });
});

/* ── RSS feed of guestbook entries ────────────────────────────────────────── *
 * Lets tau subscribe in any RSS reader to get notified of new signs.
 *
 * Why this is on the API service (not generated at build time):
 *   guestbook content changes between site builds — visitors sign at any
 *   moment. A build-time XML would be stale within minutes. Serving it from
 *   the API keeps it always-current with one tiny query per request. */
const SITE_URL  = (process.env.SITE_URL || "https://tau.htcusainc.info").replace(/\/$/, "");
const GUESTBOOK_FEED_URL = `${SITE_URL}/api/guestbook.rss`;

const recentRssStmt = db.prepare(
  `SELECT id, name, message, created_at FROM entries
   ORDER BY id DESC LIMIT 50`
);

function xmlEscape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sqliteUtcToRfc822(s) {
  // SQLite "datetime('now')" produces "YYYY-MM-DD HH:MM:SS" in UTC, no Z.
  const iso = s.includes("T") ? s : s.replace(" ", "T") + "Z";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

app.get("/api/guestbook.rss", (_req, res) => {
  const rows = recentRssStmt.all();
  const now  = new Date().toUTCString();

  const items = rows.map((r) => {
    const title = `${r.name} signed the guestbook`;
    return `    <item>
      <title>${xmlEscape(title)}</title>
      <link>${xmlEscape(SITE_URL + "/guestbook/")}</link>
      <guid isPermaLink="false">guestbook-${r.id}</guid>
      <pubDate>${sqliteUtcToRfc822(r.created_at)}</pubDate>
      <description><![CDATA[${xmlEscape(r.message)}]]></description>
    </item>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>τ — guestbook</title>
    <link>${xmlEscape(SITE_URL + "/guestbook/")}</link>
    <description>new entries on tau's guestbook.</description>
    <language>en-us</language>
    <lastBuildDate>${now}</lastBuildDate>
    <generator>guestbook-api</generator>
    <atom:link href="${xmlEscape(GUESTBOOK_FEED_URL)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
  res.type("application/rss+xml").send(xml);
});

app.post("/api/guestbook", postLimiter, async (req, res) => {
  const body = req.body || {};
  const name    = String(body.name    || "").trim();
  const message = String(body.message || "").trim();
  const hp      = String(body.hp      || "").trim();

  // 1. honeypot — silently succeed for bots
  if (hp.length > 0) {
    return res.status(201).json({ ok: true });
  }

  // 2. validation
  if (!name || !message) {
    return res.status(400).json({ error: "name and message are required." });
  }
  if (name.length > 64) {
    return res.status(400).json({ error: "name is too long (max 64 chars)." });
  }
  if (message.length > 1000) {
    return res.status(400).json({ error: "message is too long (max 1000 chars)." });
  }

  // 3. spam filter
  if (looksLikeSpam(name) || looksLikeSpam(message)) {
    // pretend it succeeded so spammers don't iterate
    return res.status(201).json({ ok: true });
  }

  // 4. insert
  const ipHash = await hashIp(req.ip || "unknown");
  insertStmt.run(name, message, ipHash);

  return res.status(201).json({ ok: true });
});

// ─── boot ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[guestbook-api] listening on :${PORT}, db at ${DB_PATH}`);
});
