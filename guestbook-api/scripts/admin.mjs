#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────────
 * guestbook-api/scripts/admin.mjs
 *
 * Tiny moderation tool for the guestbook SQLite database. Safe to run while
 * the API container is up — SQLite is in WAL mode, so concurrent reads/writes
 * just work.
 *
 * Usage (LOCALLY, from this directory):
 *   node scripts/admin.mjs list                — show every entry, newest first
 *   node scripts/admin.mjs show <id>           — full text of one entry
 *   node scripts/admin.mjs delete <id> [...]   — delete one or more by id
 *   node scripts/admin.mjs purge <text>        — delete every entry containing <text>
 *   node scripts/admin.mjs count               — how many entries total
 *
 * Usage (in PROD — DB lives in a docker volume mounted at /data):
 *   docker compose exec guestbook-api node scripts/admin.mjs list
 *   docker compose exec guestbook-api node scripts/admin.mjs delete 42
 *
 * DB path is taken from $DB_PATH (defaults to ./data/guestbook.db locally,
 * /data/guestbook.db in the container).
 * ───────────────────────────────────────────────────────────────────────────── */

import Database from "better-sqlite3";

const DB_PATH = process.env.DB_PATH || "./data/guestbook.db";

const ESC = "\x1b[";
const c = {
  pink:   (s) => `${ESC}38;5;205m${s}${ESC}0m`,
  purple: (s) => `${ESC}38;5;141m${s}${ESC}0m`,
  cyan:   (s) => `${ESC}38;5;87m${s}${ESC}0m`,
  green:  (s) => `${ESC}32m${s}${ESC}0m`,
  red:    (s) => `${ESC}31m${s}${ESC}0m`,
  muted:  (s) => `${ESC}90m${s}${ESC}0m`,
  bold:   (s) => `${ESC}1m${s}${ESC}0m`,
};

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

const [cmd, ...rest] = process.argv.slice(2);

function die(msg) { console.error(c.red("✕ ") + msg); process.exit(1); }
function ok(msg)  { console.log(c.green("✓ ") + msg); }

function cmdList() {
  const rows = db.prepare(
    `SELECT id, name, message, created_at FROM entries ORDER BY id DESC`
  ).all();
  if (rows.length === 0) {
    console.log(c.muted("(empty guestbook)"));
    return;
  }
  for (const r of rows) {
    console.log(`${c.cyan("#" + String(r.id).padStart(4, " "))}  ${c.purple(r.created_at)}  ${c.bold(r.name)}`);
    // first 80 chars of the message, single line preview
    const preview = r.message.replace(/\s+/g, " ").slice(0, 80);
    console.log(`        ${c.muted(preview)}${r.message.length > 80 ? c.muted(" ...") : ""}`);
  }
  console.log(c.muted(`\n  ${rows.length} entries`));
}

function cmdShow(id) {
  const n = Number(id);
  if (!Number.isInteger(n)) die("usage: admin show <id>");
  const r = db.prepare(`SELECT * FROM entries WHERE id = ?`).get(n);
  if (!r) die(`no entry with id ${n}`);
  console.log(c.bold(c.pink("#" + r.id)));
  console.log(c.purple("name:  ") + r.name);
  console.log(c.purple("when:  ") + r.created_at + c.muted(" (UTC)"));
  console.log(c.purple("ip:    ") + c.muted(r.ip_hash || "(none)"));
  console.log(c.purple("msg:"));
  console.log(r.message);
}

function cmdDelete(ids) {
  if (ids.length === 0) die("usage: admin delete <id> [<id> ...]");
  const stmt = db.prepare(`DELETE FROM entries WHERE id = ?`);
  const tx = db.transaction((arr) => {
    let total = 0;
    for (const raw of arr) {
      const n = Number(raw);
      if (!Number.isInteger(n)) { console.error(c.red(`skipping non-numeric id: ${raw}`)); continue; }
      const r = stmt.run(n);
      if (r.changes === 0) console.error(c.red(`no entry with id ${n}`));
      else { ok(`deleted #${n}`); total += r.changes; }
    }
    return total;
  });
  const total = tx(ids);
  console.log(c.muted(`\n  ${total} entries removed`));
}

function cmdPurge(needle) {
  if (!needle) die('usage: admin purge "<substring>"');
  const matches = db.prepare(
    `SELECT id, name, message FROM entries WHERE
       LOWER(message) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?)`
  ).all(`%${needle}%`, `%${needle}%`);
  if (matches.length === 0) { console.log(c.muted("nothing matched.")); return; }
  console.log(c.bold(c.pink(`would delete ${matches.length} entries:`)));
  for (const m of matches) {
    console.log(`  #${m.id}  ${m.name}  ${c.muted(m.message.slice(0, 60))}`);
  }
  // require explicit y/N on stdin
  process.stdout.write(c.purple("\n  type YES to confirm: "));
  let buf = "";
  process.stdin.on("data", (chunk) => {
    buf += chunk;
    if (buf.includes("\n")) {
      process.stdin.pause();
      if (buf.trim() === "YES") {
        const tx = db.transaction((arr) => {
          const stmt = db.prepare(`DELETE FROM entries WHERE id = ?`);
          for (const m of arr) stmt.run(m.id);
        });
        tx(matches);
        ok(`purged ${matches.length} entries`);
      } else {
        console.log(c.muted("aborted."));
      }
      process.exit(0);
    }
  });
}

function cmdCount() {
  const n = db.prepare(`SELECT COUNT(*) AS n FROM entries`).get().n;
  console.log(c.cyan(String(n)) + c.muted(" entries"));
}

function printHelp() {
  console.log(`
${c.bold("guestbook admin")}  ${c.muted("(db: " + DB_PATH + ")")}

  ${c.cyan("list")}                          list every entry
  ${c.cyan("show")} ${c.muted("<id>")}                    full text of one entry
  ${c.cyan("delete")} ${c.muted("<id> [<id> ...]")}      delete one or more by id
  ${c.cyan("purge")} ${c.muted("\"<substring>\"")}        delete every entry containing text (asks for YES)
  ${c.cyan("count")}                         total entry count

prod:  docker compose exec guestbook-api node scripts/admin.mjs <command>
`);
}

switch (cmd) {
  case "list":   cmdList(); break;
  case "show":   cmdShow(rest[0]); break;
  case "delete":
  case "rm":     cmdDelete(rest); break;
  case "purge":  cmdPurge(rest.join(" ")); break;
  case "count":  cmdCount(); break;
  default:       printHelp();
}
