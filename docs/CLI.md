# `tau` CLI reference

The `tau` command is the friendly face on top of the site's JSON data
files. Everything it does, you can do by hand-editing JSON; the CLI
exists to make common operations atomic, safe, and ergonomic.

## Invocation

On the goathouse server `tau` is on `$PATH`, so you can run it from
anywhere:

```bash
tau <command> [subcommand] [args]
tau help
```

Locally (laptop), from the project root:

```bash
pnpm tau <command> [subcommand] [args]
```

Both forms call `scripts/cli/tau.mjs`, which dispatches to one of the
modules under `scripts/cli/commands/`.

## Global behaviour

* **Atomic writes.** Every JSON write goes through `writeJson()` in
  `scripts/cli/lib/data.mjs`, which writes to a temp file and renames.
  A crash mid-write never corrupts the live file.
* **Reindexing.** Commands that touch shrines, albums, or photos
  automatically regenerate the corresponding index JSON so the nav
  stays in sync.
* **`$EDITOR`.** Long-form fields (post bodies, project descriptions,
  `tau now edit`) open in `$EDITOR` (falls back to `nano`).
* **Confirmations.** Anything destructive prompts before acting.

After any content change, run **`tau publish`** to rebuild + redeploy.

---

## Commands

Each subsection lists the verbs the command supports. Italic placeholders
are required, square brackets are optional.

### `tau post` — blog posts on the home feed

```
tau post add                       interactive: create a new post
tau post list                      list every post with id + date
tau post edit <id>                 edit body in $EDITOR
tau post delete <id>               remove a post (asks for confirmation)
```

Each post has: `id` (slug), `title`, `date`, `body` (markdown-ish text).
Data: `src/data/posts.json`. The slug is unique-ified automatically.

The home page shows the latest 3; the full archive is paginated at
`/void`.

### `tau project` — projects on `/projects`

```
tau project add                    interactive: title, summary, status
tau project list                   list with id + status + progress
tau project edit <id>              edit description in $EDITOR
tau project status <id> <status>   set: in-progress | backlog | complete | shelved
tau project backlog                list every project currently in the backlog
tau project backlog <id>           shortcut for `status <id> backlog`
tau project progress <id> <pct>    set 0..100
tau project link <id> add <label> <url>
tau project link <id> remove <label>
tau project delete <id>
```

`shelved` projects are demoted to `/projects/archive`; everything else
shows on `/projects`. Links surface as buttons on the project card.

### `tau now` — edit the `/now` page

```
tau now edit          dump now.json into $EDITOR; validates JSON on save
tau now               (alias for edit)
```

The page's "last touched" date stamps automatically from the file's mtime.

### `tau video` — featured videos on `/videos`

```
tau video add                       prompts for title / url / note
tau video list                      list current featured videos
tau video edit <index>              edit one by index
tau video delete <index>            remove one by index
```

The featured section is capped at 6. After that, drop the oldest.

### `tau channel` — YouTube channels aggregated on `/videos`

```
tau channel add                     prompts for label, channel-id, url
tau channel list                    list every tracked channel
tau channel delete <label>          stop pulling that channel's RSS
```

`fetch-feeds.mjs` walks this list at build time and writes
`youtube-feed.json`, which the page reads.

### `tau watching` — entertainment buckets (`/entertainment`)

```
tau watching add    <medium> <bucket> "<entry>"
tau watching remove <medium> <bucket> "<entry>"
tau watching move   <medium> <from-bucket> <to-bucket> "<entry>"
tau watching list   [medium] [bucket]
```

* `medium` = `shows | games | books | movies`
* `bucket` = `currently | favorites | backlog | completed`

`move currently completed` is the typical path when you finish something.

### `tau shrine` — raw HTML shrines under `public/shrine/`

```
tau shrine new <slug>      copy _template.html → <slug>.html, reindex nav
tau shrine list            list every shrine + path
tau shrine delete <slug>   remove the file (asks for confirmation)
```

Shrines are hand-edited HTML — open the file in your editor and go.
Sibling images live in `public/shrine/<slug>/`.

### `tau photo` — gallery photos

```
tau photo add <file> <album>       copy file into public/images/<album>/
tau photo delete <album> <file>    remove a photo
tau photo list [album]             list photos (optionally by album)
```

Allowed extensions: jpg, jpeg, png, gif, webp, avif. The album folder is
auto-reindexed.

### `tau album` — gallery album folders

```
tau album new <slug>       create public/images/<slug>/ + reindex
tau album list             list every album + photo count
tau album delete <slug>    remove an *empty* album (won't delete photos)
```

### `tau track` — music files in `public/music/`

```
tau track add <file>       copy an audio file into public/music/
tau track delete <name>    remove a track
tau track list             list every track
```

Allowed extensions: mp3, ogg, wav, flac, m4a. Metadata (title, date,
notes) lives in `src/data/tracks.json` — hand-edit after add for now.

### `tau link` — outbound links on `/links`

```
tau link add "<group>" "<label>" <url> [note]
tau link remove "<group>" "<label>"
tau link list
tau link group add "<group>"
tau link group rename "<old>" "<new>"
tau link group delete "<group>"
```

Groups are headings on the page. Add links under any group you choose.

### `tau social` — the social grid on `/socials`

```
tau social add <label> <handle> <url> <icon>
tau social remove <label>
tau social list
```

`icon` must match an entry in `src/components/SocialIcon.tsx`. Current
keys: `github mastodon bandcamp matrix email rss discord youtube
soundcloud linkedin globe`.

Set `url` to `#` for a display-only tile with no link (used for things
like a Discord handle).

### `tau button` — 88×31 buttons on `/links`

```
tau button add "<alt>" <image-path> <url>
tau button remove "<alt>"
tau button list
```

`image-path` is the path under `public/` — e.g.
`/blinkies/neocities.gif`. Drop the image file into `public/blinkies/`
first.

### `tau publish` — push edits live

```
tau publish
```

Two behaviours:

1. **On the server** (`docker-compose.yml` present and `docker compose`
   works): rebuilds the `tau-site` image and restarts the container.
   Only the static site container is touched — the `tau-site-api`
   container keeps running with its DB intact.
2. **On a laptop** (no docker available): runs `pnpm build` as a sanity
   check and prints the rsync + ssh commands you'd run to deploy.

`tau publish` does **not** touch `tau-site-api`. If you edited code in
`guestbook-api/`, also:

```bash
docker compose build tau-site-api && docker compose up -d tau-site-api
```

---

## Adding a new command

Drop a file into `scripts/cli/commands/<name>.mjs` exporting `{ run }`
(at minimum):

```js
// scripts/cli/commands/example.mjs
export async function run([sub, ...rest]) {
  switch (sub) {
    case "hello": return console.log("hi from example", rest);
    default:      return console.log("usage: tau example hello [...]");
  }
}
```

Then register it in `scripts/cli/tau.mjs`:

```js
const COMMANDS = {
  // ...existing entries...
  example: () => import("./commands/example.mjs"),
};
```

Run with `tau example hello world`. That's it.

The `lib/` modules give you common building blocks:

* `lib/io.mjs` — colored print helpers (`c`, `println`, `ok`, `fail`,
  `info`), prompts (`ask`, `confirm`, `pick`), and the `$EDITOR` helper.
* `lib/data.mjs` — atomic `readJson`/`writeJson`, `slugify`,
  `uniqueSlug`, and `fromRoot()` for resolving project paths.
* `lib/dates.mjs` — ISO timestamps and a friendly display format.
* `lib/reindex.mjs` — `reindexShrines()` and `reindexAlbums()` for
  commands that modify those collections.

---

## See also

* [`docs/tau-cli-guide.pdf`](./tau-cli-guide.pdf) — illustrated walkthrough
* [CONTENT.md](./CONTENT.md) — what each command's data ends up rendering
* [API.md](./API.md) — guestbook API + moderation tools
