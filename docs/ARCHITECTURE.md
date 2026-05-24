# Architecture

A high-level tour of how **tau-site** is built, why each piece exists, and
how the moving parts fit together.

If you're trying to *change something*, read [CONTENT.md](./CONTENT.md) for
"where do I edit X" or [CLI.md](./CLI.md) for the `tau` command reference.
This document is for understanding the system as a whole.

---

## Tech stack at a glance

| Layer        | Choice                          | Why                                                                                  |
| ------------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| Framework    | **Next.js 16** (App Router)     | File-based routing, server components, and a real static-export mode (`out/`).       |
| UI library   | React 19                        | Bundled with Next.js; only used for the React pages, not the shrines.                |
| Styling      | **Tailwind v4** + custom palette | Utility-first, zero CSS-in-JS runtime cost. Palette tokens live in `src/app/globals.css`. |
| Content      | **Plain JSON files**            | Versioned with the code. Editable by hand or via the `tau` CLI. No CMS, no DB for static content. |
| Site server  | **nginx** (alpine)              | Serves the static export. Tiny, fast, no Node in the runtime image.                  |
| Guestbook    | **Express 4** + **better-sqlite3** | The only piece that needs a real backend. Single file, single table.                |
| Database     | **SQLite** (WAL mode)           | One file, atomic, survives container rebuilds via a bind mount.                      |
| Orchestration | **Docker compose**             | Two services on a shared external Traefik network.                                   |
| Edge         | **Traefik** (external)          | TLS termination, routing, middleware chain (`secured@docker`).                       |
| CLI tooling  | Node ESM (`scripts/cli/*.mjs`)  | No build step, no deps — just `node --experimental` features baked into Node 22.     |
| Package mgr  | **pnpm** + corepack             | Fast, strict, lockfile in repo.                                                      |

---

## Repository layout

```
tau-site/
├── src/
│   ├── app/                Next.js App Router pages (one folder per route)
│   ├── components/         React components shared across pages
│   ├── data/               JSON content files (and tiny .ts loaders)
│   └── lib/                Small helpers (feed aggregator, mtime, …)
├── public/                 Files served verbatim by nginx
│   ├── shrine/             Hand-written HTML shrines (NOT React)
│   ├── images/<album>/     Gallery photos, organized by album folder
│   ├── music/              Audio tracks
│   └── blinkies/           88×31 button GIFs
├── scripts/
│   ├── cli/                The `tau` CLI (see CLI.md)
│   ├── fetch-feeds.mjs     YouTube channel RSS pull, build-time
│   ├── index-shrines.mjs   Scans public/shrine/*.html → src/data/shrines.json
│   ├── index-albums.mjs    Scans public/images/*/   → src/data/albums.json
│   └── build-rss.mjs       Posts RSS feed, generated into out/feed.xml
├── guestbook-api/          Sibling project — Express + SQLite (see API.md)
├── Dockerfile              Multi-stage build: node → static export → nginx
├── docker-compose.yml      Site + guestbook-api together (see DEPLOYMENT.md)
└── nginx.conf              Static-export-friendly nginx config
```

---

## Two services, one domain

The site is one Docker compose project with **two services**:

```
                        ┌─────────────────────────────┐
   tau.htcusainc.info ──▶│         Traefik             │
                        │   (TLS, routing, security)  │
                        └──────────────┬──────────────┘
                                       │
              ┌────────────────────────┴────────────────────────┐
              │ Host = tau.htcusainc.info                       │
              │                                                 │
              ▼                                                 ▼
       Path != /api/*                                    Path = /api/*
       priority 10                                       priority 100
              │                                                 │
              ▼                                                 ▼
    ┌──────────────────────┐                       ┌────────────────────────┐
    │     tau-site         │                       │     tau-site-api       │
    │   (nginx :80)        │                       │  (Node + Express :3001)│
    │                      │                       │                        │
    │  static export from  │                       │  Express 4             │
    │  Next.js out/        │                       │  better-sqlite3        │
    │                      │                       │  POST/GET /api/guestbook│
    │                      │                       │  GET /api/guestbook.rss│
    └──────────────────────┘                       └───────────┬────────────┘
                                                                │
                                                                ▼
                                          /mnt/fentuale/appdata/tau-site/guestbook/
                                                       guestbook.db (bind mount)
```

**Why two services and not one?**

* The static site has *no* server-side logic at runtime — every page is HTML
  rendered at build time. nginx is faster, smaller, and lower-blast-radius
  than running Node in production.
* The guestbook is the only feature that needs to read/write live data.
  Isolating it means content changes redeploy the site without touching
  the database container, and DB upgrades don't risk taking the site down.
* Independent rebuild cycles: `docker compose build tau-site` is a 20-second
  static-build cycle; `docker compose build tau-site-api` only runs when
  you change the API code (rare).

---

## Build pipeline

```
   ┌─────────────────────────────────────────────────────────────┐
   │                       pnpm prebuild                          │
   │   ┌──────────────┐ ┌─────────────┐ ┌────────────────────┐  │
   │   │index-shrines │ │index-albums │ │  fetch-feeds       │  │
   │   │  *.html scan │ │ */ scan     │ │ YouTube RSS pull   │  │
   │   └──────┬───────┘ └──────┬──────┘ └─────────┬──────────┘  │
   │          │                │                  │              │
   │          ▼                ▼                  ▼              │
   │   shrines.json       albums.json        youtube-feed.json   │
   └─────────────────────────┬────────────────────────────────────┘
                              │
                              ▼
   ┌─────────────────────────────────────────────────────────────┐
   │                       next build                             │
   │                                                              │
   │   React pages read JSON from src/data/                       │
   │      → server-render to static HTML (output: "export")       │
   │      → static assets fingerprinted to /_next/static/         │
   │      → final tree written to ./out/                          │
   └─────────────────────────┬────────────────────────────────────┘
                              │
                              ▼
   ┌─────────────────────────────────────────────────────────────┐
   │                       pnpm postbuild                         │
   │                                                              │
   │   build-rss.mjs reads posts.json → writes out/feed.xml       │
   └─────────────────────────────────────────────────────────────┘
```

The Dockerfile runs this whole pipeline at build time, then **discards**
the Node toolchain and ships only `out/` to the runtime stage's nginx.

---

## Data flow: how content becomes pixels

Everything that's editable lives in `src/data/*.json` or under `public/`.

1. **You edit a JSON file** (directly, or with `tau <command>`).
2. **A `.ts` loader** in `src/data/` (e.g. `posts.ts`) imports the JSON,
   stamps types onto it, and exports a typed array.
3. **A React page** under `src/app/<route>/page.tsx` imports the typed
   array and renders it.
4. **Next.js's static export** turns that page into HTML at build time.
5. **nginx** serves the HTML.

There is no runtime data fetching for the static site. Every change requires
a rebuild. That's the trade — fewer moving parts, faster page loads, no
backend to keep running.

The **guestbook** is the exception: its React page calls `/api/guestbook`
on mount to fetch live entries, and POSTs new ones. Traefik routes
`/api/*` to the API container, everything else to nginx.

---

## Static-export quirks worth knowing

* **`output: "export"`** in `next.config.mjs` → no SSR/ISR, no dynamic
  routes that aren't pre-generated. Every page must be statically
  renderable.
* **`trailingSlash: true`** → URLs are `/now/`, not `/now`. nginx serves
  `route/index.html`. The pattern is matched in `nginx.conf`'s `try_files`.
* **Dynamic params** (`[id]`, `[album]`, `[photo]`, `[page]`) require
  `generateStaticParams()` so Next knows every path to pre-render at
  build time. See `src/app/projects/[id]/page.tsx` for the pattern.

---

## Generated indexes

A few JSON files in `src/data/` are **not** hand-edited — they're rebuilt
on every `pnpm prebuild`:

| File                | Generated by                  | Source of truth                |
| ------------------- | ----------------------------- | ------------------------------ |
| `shrines.json`      | `scripts/index-shrines.mjs`   | `public/shrine/*.html`         |
| `albums.json`       | `scripts/index-albums.mjs`    | `public/images/<album>/`       |
| `youtube-feed.json` | `scripts/fetch-feeds.mjs`     | YouTube RSS for each channel   |

`shrines.json` and `albums.json` are also regenerated automatically by the
`tau` CLI whenever you add/remove a shrine, album, or photo, so the nav
stays in sync without a full rebuild step.

---

## Why this stack, not something else?

* **Why not WordPress / Ghost / Hugo?** Tau wanted full control of the
  React component tree and the JSX. Hugo's templating is fine but limits
  custom interactivity. WordPress is overkill for a single-author site
  that doesn't have comments outside the guestbook.
* **Why not Vercel?** Self-hosted by design. No telemetry, no third
  parties, runs on tau's own server.
* **Why static export and not SSR?** Everything except the guestbook
  *is* static. SSR would mean keeping a Node process alive 24/7 for no
  benefit. Static + nginx is faster and cheaper to operate.
* **Why SQLite for the guestbook and not Postgres?** A file. WAL mode
  handles concurrency. Backup is `cp`. There are dozens of entries, not
  millions. A separate DB process would be ceremony for nothing.

---

## See also

* [CONTENT.md](./CONTENT.md) — page-by-page tour of the site and where to edit each kind of content
* [CLI.md](./CLI.md) — full reference for the `tau` content CLI
* [API.md](./API.md) — guestbook-api endpoints, schemas, rate limits
* [DEPLOYMENT.md](./DEPLOYMENT.md) — Docker compose layout, Traefik labels, deploy workflow
