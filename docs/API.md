# Guestbook API

The single piece of tau-site that needs a real backend. Tiny Express
service backed by SQLite. Lives in `guestbook-api/`, runs in its own
container `tau-site-api`.

* Source: [`guestbook-api/src/server.js`](../guestbook-api/src/server.js)
  — intentionally one file. Split it if it ever crosses 300 lines.
* Reverse proxied at `https://tau.htcusainc.info/api/*` by Traefik.
* Database file: `/data/guestbook.db` inside the container, bind-mounted
  from `/mnt/fentuale/appdata/tau-site/guestbook/` on the host so it
  survives container rebuilds.

---

## Endpoints

### `GET /health`

```bash
curl https://tau.htcusainc.info/api/health
# (actually internal — Traefik routes /api/* so /api/health hits this)
```

Liveness probe. Always returns `200 { "ok": true }` unless the process
is dead.

### `GET /api/guestbook`

Returns the latest 100 entries, newest first.

```bash
curl https://tau.htcusainc.info/api/guestbook
```

```json
{
  "entries": [
    {
      "id": 42,
      "name": "miguel",
      "message": "hi from elsewhere",
      "created_at": "2026-05-23 21:29:00"
    },
    ...
  ]
}
```

* `created_at` is SQLite's `datetime('now')` output — UTC, no timezone
  suffix, formatted `YYYY-MM-DD HH:MM:SS`.
* No pagination. The site UI doesn't need it. If you ever do, add a
  `?before=<id>` cursor — the index `idx_entries_created_at` already
  makes this cheap.

### `POST /api/guestbook`

Sign the guestbook. The site's `/guestbook` page calls this from the
browser; you can also `curl` it.

```bash
curl -X POST https://tau.htcusainc.info/api/guestbook \
  -H "Content-Type: application/json" \
  -d '{"name":"miguel","message":"hi","hp":""}'
```

**Body** (JSON):

| Field     | Type   | Required | Limits                  | Notes                                |
| --------- | ------ | -------- | ----------------------- | ------------------------------------ |
| `name`    | string | yes      | non-empty, ≤ 64 chars   | trimmed                              |
| `message` | string | yes      | non-empty, ≤ 1000 chars | trimmed                              |
| `hp`      | string | yes      | must be empty           | honeypot — bots fill it, get dropped |

The honeypot field is rendered as a hidden `<input>` on the React form;
real users never fill it.

**Responses:**

| Status | Body                                                  | When                                 |
| ------ | ----------------------------------------------------- | ------------------------------------ |
| 201    | `{ "ok": true }`                                      | Success **or** silent honeypot drop  |
| 201    | `{ "ok": true }`                                      | Silent spam-filter drop              |
| 400    | `{ "error": "name and message are required." }`       | Empty `name` or `message`            |
| 400    | `{ "error": "name is too long (max 64 chars)." }`     | `name.length > 64`                   |
| 400    | `{ "error": "message is too long (max 1000 chars)." }`| `message.length > 1000`              |
| 429    | `{ "error": "too many posts. try again later." }`     | More than 3 successful POSTs in 1h   |

Spammers get a silent 201 so they don't iterate on the response.

### `GET /api/guestbook.rss`

RSS 2.0 feed of the latest 50 signs. Content-Type `application/rss+xml`.

```bash
curl https://tau.htcusainc.info/api/guestbook.rss
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>τ — guestbook</title>
    <link>https://tau.htcusainc.info/guestbook/</link>
    <description>new entries on tau's guestbook.</description>
    ...
    <item>
      <title>miguel signed the guestbook</title>
      <link>https://tau.htcusainc.info/guestbook/</link>
      <guid isPermaLink="false">guestbook-42</guid>
      <pubDate>Sat, 23 May 2026 21:29:00 GMT</pubDate>
      <description><![CDATA[hi from elsewhere]]></description>
    </item>
    ...
  </channel>
</rss>
```

The feed lives on the API (not generated at build time) so it stays
current between site rebuilds.

---

## Spam protection (layered)

1. **Honeypot** (`hp`) — first line, kills the dumb bots.
2. **Rate limit** — `express-rate-limit`, 3 successful POSTs per IP per
   hour. Trusts exactly one proxy hop (`app.set("trust proxy", 1)`)
   because Traefik sits in front; this lets us trust its
   `X-Forwarded-For` without trusting arbitrary client headers.
3. **Word/URL filter** — substring match against `PROFANITY` in
   `server.js` + auto-reject if ≥ 4 URLs in one message. Drops silently
   with a fake 201.
4. **Length caps** — name ≤ 64, message ≤ 1000.
5. **CORS allowlist** — only the production origin and
   `http://localhost:3000` can POST from a browser. `curl` and
   server-to-server calls have no Origin and are allowed.

If you find new spam patterns: append words to the `PROFANITY` array in
`guestbook-api/src/server.js`, rebuild the API container.

---

## Database

### Schema

```sql
CREATE TABLE entries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  message    TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  ip_hash    TEXT
);
CREATE INDEX idx_entries_created_at ON entries(created_at DESC);
```

* SQLite in WAL mode → concurrent reads work, writes serialize cleanly.
* `ip_hash` is the first 16 hex chars of
  `SHA-256(ip + ":guestbook-salt")`. We **never store raw IPs** — the
  hash is just enough to spot one address spamming.
* No deletes from the API; moderation goes through the admin script.

### Backups

The DB file lives on the host at
`/mnt/fentuale/appdata/tau-site/guestbook/guestbook.db`. To snapshot:

```bash
# from the host
cp /mnt/fentuale/appdata/tau-site/guestbook/guestbook.db \
   ~/backups/guestbook-$(date +%F).db
```

Or via the container (works because WAL mode):

```bash
docker compose exec tau-site-api \
  cp /data/guestbook.db /data/guestbook-backup.db
```

A SQLite file is self-contained. Restore = put it back.

---

## Moderation: `guestbook-api/scripts/admin.mjs`

Tiny CLI for viewing and deleting entries. Uses `better-sqlite3`
directly, so it works while the API is running (WAL mode).

```
node scripts/admin.mjs list                show every entry, newest first
node scripts/admin.mjs show <id>           full text of one entry
node scripts/admin.mjs delete <id> [...]   delete one or more by id
node scripts/admin.mjs purge "<text>"      delete every entry containing <text>
node scripts/admin.mjs count               how many entries total
```

**Locally** (you'd need `npm install` in `guestbook-api/` first):

```bash
cd guestbook-api
node scripts/admin.mjs list
```

**In production** (DB lives in the docker volume, not on the host fs):

```bash
docker compose exec tau-site-api node scripts/admin.mjs list
docker compose exec tau-site-api node scripts/admin.mjs delete 42
```

`purge` asks for confirmation before nuking matches. The DB path is
taken from `$DB_PATH`, which the container sets to `/data/guestbook.db`.

---

## Direct SQL

If you need it (e.g. weird query for one-off moderation):

```bash
# inside container — installs sqlite once, then drops you into a shell
docker compose exec tau-site-api sh -c \
  "apk add --no-cache sqlite && sqlite3 /data/guestbook.db"
```

Useful queries:

```sql
.tables
.schema entries

-- newest 20 entries, with a preview of each message
SELECT id, name, created_at, substr(message, 1, 40)
FROM   entries ORDER BY id DESC LIMIT 20;

-- entries grouped by ip_hash (find a spammer)
SELECT ip_hash, COUNT(*) AS n, MIN(created_at), MAX(created_at)
FROM   entries
GROUP  BY ip_hash
ORDER  BY n DESC;

-- delete one
DELETE FROM entries WHERE id = 42;
```

---

## Environment variables

| Variable        | Default                                                       | Purpose                                |
| --------------- | ------------------------------------------------------------- | -------------------------------------- |
| `PORT`          | `3001`                                                        | TCP port the server listens on.        |
| `DB_PATH`       | `./data/guestbook.db`                                         | SQLite file location.                  |
| `CORS_ORIGINS`  | `https://tau.htcusainc.info,http://localhost:3000`            | Comma-separated allowed browser origins.|
| `SITE_URL`      | `https://tau.htcusainc.info`                                  | Used for `<link>` elements in the RSS feed. |

These are all set in `docker-compose.yml` for production.

---

## Why these design choices?

* **One file, no router files.** The whole API is < 200 lines. A router
  framework would be more code than the routes themselves.
* **Why not Postgres?** A guestbook gets tens of entries, not millions.
  SQLite is one file, no daemon, backup is `cp`.
* **Why silent 201s for spam?** Spammers iterate when they see errors.
  Pretending it worked makes them think they got through and move on.
* **Why hash IPs?** Privacy. We want to identify abusers without keeping
  a database of who visited.
* **Why trust exactly one proxy hop?** `trust proxy: true` would trust
  any `X-Forwarded-For` header from anywhere — an attacker could spoof
  their IP and bypass rate limits. `1` says "trust Traefik, no further."

---

## See also

* [DEPLOYMENT.md](./DEPLOYMENT.md) — how the container is wired up
* [ARCHITECTURE.md](./ARCHITECTURE.md) — why two services, not one
