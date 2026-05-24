# Content guide

A page-by-page tour of every route on the site, what shows up there, where
the data lives, and how to change it.

You should never need to touch React to update content. Every page reads
from a JSON file under `src/data/` or scans a folder under `public/`.

If you're editing on the server (the normal flow), the `tau` CLI is
already on your `$PATH`. Run `tau help` for the full menu, or jump to
[CLI.md](./CLI.md) for command reference.

---

## Where each kind of content lives

| Content                | Data source                                      | CLI command           |
| ---------------------- | ------------------------------------------------ | --------------------- |
| Home feed posts        | `src/data/posts.json`                            | `tau post`            |
| Projects               | `src/data/projects.json`                         | `tau project`         |
| /now page sections     | `src/data/now.json`                              | `tau now edit`        |
| Featured videos        | `src/data/featured-videos.json`                  | `tau video`           |
| YouTube channels       | `src/data/channels.json`                         | `tau channel`         |
| Entertainment buckets  | `src/data/entertainment.json`                    | `tau watching`        |
| 88×31 buttons          | `src/data/buttons.json` + `public/blinkies/`     | `tau button`          |
| Socials                | `src/data/socials.json`                          | `tau social`          |
| Outbound /links        | `src/data/links.json`                            | `tau link`            |
| Shrines (raw HTML)     | `public/shrine/<name>.html`                      | `tau shrine`          |
| Gallery photos         | `public/images/<album>/*`                        | `tau photo`, `tau album` |
| Music tracks           | `public/music/*` (metadata in `tracks.json`)     | `tau track`           |
| Guestbook entries      | SQLite DB (managed by API, moderated separately) | `guestbook-api/scripts/admin.mjs` |

After any content change, run `tau publish` to rebuild + redeploy the site.

---

## Route map

### `/` — Home

The landing page. Three things:

1. **Tagline + bio** — edit directly in `src/app/page.tsx` (rare).
2. **Updates log** — auto-derived from `posts.json` + `projects.json`.
   Recent posts and project status changes show up here in date order.
   See `src/lib/feed.ts` for the merge logic.
3. **Latest 3 posts** — a slice of `posts.json`, newest first.

The full post archive lives at `/void` and `/void/p/<page>`.

### `/now`

A "now" page in the sense of [nownownow.com](https://nownownow.com/about):
what tau is doing *right now*. Multiple labeled sections, each a list of
short lines.

* Data: `src/data/now.json`
* Edit: `tau now edit` (opens in `$EDITOR`)
* The "last touched" date at the top is **auto-stamped from the file
  mtime** — saving the file updates the date.

### `/void` and `/void/p/<page>`

Paginated archive of every post. Same data as the home feed
(`posts.json`) but every entry, paginated 10-per-page.

### `/projects` and `/projects/[id]` and `/projects/archive`

* `/projects` — every non-archived project, grouped by status
  (in-progress, planned, complete, shelved). In-progress ones are
  promoted to the top.
* `/projects/[id]` — per-project detail page with description, link
  buttons, and progress.
* `/projects/archive` — shelved/old projects.

Data: `src/data/projects.json`. Use `tau project` to add or edit.

### `/videos` and `/videos/archive`

Featured videos and per-channel feeds.

* **Top section** — featured videos, capped at 6. Hand-picked, with notes.
* **Channels** — for each entry in `channels.json`, the latest entries
  from that channel's YouTube RSS, fetched at build time by
  `scripts/fetch-feeds.mjs` and cached in `youtube-feed.json`.

Data: `src/data/featured-videos.json` (`tau video`), `src/data/channels.json` (`tau channel`).

### `/entertainment` and `/entertainment/archive`

Three media types — shows, games, books — across four buckets:
**currently**, **favorites**, **backlog**, and **completed**.

The main page shows three columns; `/entertainment/archive` shows only
the **completed** bucket across all media.

Data: `src/data/entertainment.json`. Use `tau watching`.

### `/gallery`, `/gallery/<album>`, `/gallery/<album>/<photo>`

A folder of folders.

* `/gallery` — album index, generated from `src/data/albums.json`.
* `/gallery/<album>` — every photo in that album.
* `/gallery/<album>/<photo>` — single-photo detail page with a back link.

Albums are just folders: `public/images/<album>/`. Drop a photo in via
`tau photo add <file> <album>`. The album index regenerates automatically.

### `/music`

Custom audio player over the files in `public/music/`. Metadata (title,
date, notes) sits next to the audio in `src/data/tracks.json`.

Add a track: `tau track add <file>` then add the metadata in `tracks.json`.

### `/socials`

Grid of buttons linking to tau's accounts elsewhere on the web. Tiles
without a real URL (`"url": "#"`) render as non-clickable display tiles
— useful for things like a Discord handle.

Data: `src/data/socials.json`. Available icons live in
`src/components/SocialIcon.tsx`.

### `/links`

Two things on this page:

1. **Outbound link groups** — organized by heading
   (e.g. "Reading", "Tools"). Data: `src/data/links.json`.
2. **88×31 button wall** — the classic web ring buttons. Data:
   `src/data/buttons.json`; image files in `public/blinkies/`.

### `/guestbook`

The only page with a real backend. Calls the **guestbook-api** service
to list and post entries.

* List: `GET /api/guestbook`
* Sign: `POST /api/guestbook { name, message, hp }`

Spam protection, RSS, and rate limits live in the API. See [API.md](./API.md).

### Shrines (`/shrine/<name>.html`)

Raw HTML, hand-written, **not** React. Each shrine is whatever you want
it to be — fanpage, info dump, ASCII art, weird-web experiments.

* Files: `public/shrine/<name>.html`
* Template: `public/shrine/_template.html` (a copy target, not served)
* Sibling assets: drop them in `public/shrine/<name>/` and reference as
  `/shrine/<name>/your-image.jpg`

`tau shrine new <name>` copies the template and adds the shrine to the
nav's Shrines dropdown.

---

## RSS feeds

Two feeds, both linked in the site footer:

| Feed                       | URL                                           | Generated by                   |
| -------------------------- | --------------------------------------------- | ------------------------------ |
| Posts (home feed)          | `https://tau.htcusainc.info/feed.xml`         | `scripts/build-rss.mjs` (build-time) |
| Guestbook signs            | `https://tau.htcusainc.info/api/guestbook.rss`| Express handler in `server.js` (live) |

Posts is build-time because it only changes on a rebuild. Guestbook is
served live by the API so it stays current between site rebuilds.

---

## The auto-derived bits (don't edit these by hand)

These JSON files exist on disk but are **rewritten on every build**.
Editing them directly will lose your changes.

| File                          | Rebuilt by                       |
| ----------------------------- | -------------------------------- |
| `src/data/shrines.json`       | `scripts/index-shrines.mjs`      |
| `src/data/albums.json`        | `scripts/index-albums.mjs`       |
| `src/data/youtube-feed.json`  | `scripts/fetch-feeds.mjs`        |
| `out/feed.xml`                | `scripts/build-rss.mjs`          |

For shrines and albums the `tau` CLI also reindexes immediately after
add/remove operations, so you don't need a full prebuild to see the nav
update.

---

## "What if I just want to hand-edit JSON?"

That's fine — the CLI exists to make common operations safer (atomic
writes, slug uniqueness, automatic reindexing), but the files themselves
are just JSON. Open one in your editor, save, run `tau publish` to
rebuild.

The atomic-write helper lives in `scripts/cli/lib/data.mjs` — it writes
to a temp file then renames, so a crash mid-write never corrupts the
real file.

---

## See also

* [CLI.md](./CLI.md) — every `tau` subcommand with examples
* [ARCHITECTURE.md](./ARCHITECTURE.md) — the bigger picture
* [API.md](./API.md) — guestbook API + admin tooling
* [DEPLOYMENT.md](./DEPLOYMENT.md) — how to push changes live
