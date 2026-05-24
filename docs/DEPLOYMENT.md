# Deployment

How tau-site is deployed and operated on **goathouse**, tau's home
server, behind a shared Traefik instance.

If you just want the everyday "I edited content, push it live" answer:
**run `tau publish`** from anywhere in the project on the server. The
rest of this doc explains what that actually does.

---

## Layout on the host

```
/docker/tau-site/                       project root (this repo)
├── docker-compose.yml                  the stack definition
├── Dockerfile                          tau-site (nginx static)
├── guestbook-api/Dockerfile            tau-site-api (Node)
└── ...

/mnt/fentuale/appdata/tau-site/
└── guestbook/
    └── guestbook.db                    persistent SQLite file
                                        (bind-mounted into the API container)
```

The compose project is `tau-site`. The two containers it owns are:

* `tau-site`      — nginx serving `out/` (the static export)
* `tau-site-api`  — Node + Express + SQLite

Both attach to the **external** `traefik-net` network so Traefik can
route to them.

---

## How Traefik routes the domain

Both containers share `tau.htcusainc.info`. Routing is by **path** with
priority disambiguation:

| Router              | Match                                              | Priority | Service                             |
| ------------------- | -------------------------------------------------- | -------- | ----------------------------------- |
| `tau-site`          | `Host(tau.htcusainc.info)`                         | 10       | `tau-site:80`     (nginx)           |
| `tau-site-api`      | `Host(tau.htcusainc.info) && PathPrefix(/api)`     | 100      | `tau-site-api:3001` (Express)       |

The higher-priority `/api` router wins for anything under `/api/*`,
everything else falls through to the static site. Both routers go
through Traefik's `secured@docker` middleware chain (CrowdSec, security
headers, rate-limit, gzip).

TLS is wildcard `*.htcusainc.info` provisioned via acme.sh and served
through Traefik's file provider, so the labels just declare `tls=true`
— no certResolver to configure per-service.

---

## The compose file

Top-level shape (see `docker-compose.yml` for the canonical version):

```yaml
services:
  tau-site:
    build: .
    container_name: tau-site
    restart: unless-stopped
    security_opt: [ "no-new-privileges:true" ]
    networks: [ traefik-net ]
    labels:
      # Router: anything to tau.htcusainc.info (not /api) lands here.
      - traefik.http.routers.tau-site.rule=Host(`tau.htcusainc.info`)
      - traefik.http.routers.tau-site.priority=10
      - traefik.http.services.tau-site.loadbalancer.server.port=80
      - ... (TLS + middlewares)

  tau-site-api:
    build: ./guestbook-api
    container_name: tau-site-api
    restart: unless-stopped
    security_opt: [ "no-new-privileges:true" ]
    environment:
      CORS_ORIGINS: "https://tau.htcusainc.info"
      DB_PATH:      "/data/guestbook.db"
      SITE_URL:     "https://tau.htcusainc.info"
    volumes:
      - /mnt/fentuale/appdata/tau-site/guestbook:/data
    networks: [ traefik-net ]
    labels:
      - traefik.http.routers.tau-site-api.rule=Host(`tau.htcusainc.info`) && PathPrefix(`/api`)
      - traefik.http.routers.tau-site-api.priority=100
      - traefik.http.services.tau-site-api.loadbalancer.server.port=3001
      - ... (TLS + middlewares)

networks:
  traefik-net:
    external: true
```

### Why these decisions

* **`restart: unless-stopped`** — survives a server reboot but respects a
  manual `docker compose stop`.
* **`no-new-privileges:true`** — process can't gain new caps after start.
  Cheap defence-in-depth.
* **External `traefik-net`** — the network is owned by the main Traefik
  stack, not by this compose project. Tearing this stack down doesn't
  break Traefik or any other service on the same network.
* **Bind mount instead of named volume** for the DB — easier to back up
  with regular host-level tools (`cp`, `rsync`, `borg`, whatever).

---

## Everyday operations

All from inside `/docker/tau-site/` on goathouse.

### Push a content change live

```bash
tau publish
```

This rebuilds **only** `tau-site` and recreates the container. The
guestbook keeps running with its DB intact.

What it actually runs:

```bash
docker compose build tau-site
docker compose up -d  tau-site
```

Build is ~20s on a warm cache (only `COPY . .` and `pnpm build` re-run).

### Push an API code change live

```bash
docker compose build tau-site-api
docker compose up -d  tau-site-api
```

The DB is bind-mounted from the host, so the entries survive the
container recreate.

### Tail logs

```bash
docker compose logs -f                # both services interleaved
docker compose logs -f tau-site       # just nginx
docker compose logs -f tau-site-api   # just the guestbook
```

### Stop / start / restart

```bash
docker compose down                   # stop + remove containers (keeps DB)
docker compose up -d                  # bring everything back
docker compose restart tau-site-api   # restart just one
```

### Status

```bash
docker compose ps
docker ps --filter name=tau-site
```

---

## Editing on the server

Tau's day-to-day workflow is to SSH into goathouse and edit there,
because the `tau` CLI on the server can immediately rebuild and deploy.
The server is the source of truth.

```bash
ssh tau@goathouse
cd /docker/tau-site               # or use tau from anywhere

tau post add
tau publish
```

The laptop copy at `~/Documents/tau-site/` is fine for code surgery on
React components, but **does drift** for content files (posts, projects,
links, etc.) because those get edited on the server.

If you need the laptop and server in sync, **pull from the server** —
don't push the laptop's stale content over the server's.

---

## Backups

### Guestbook DB

```bash
# manual snapshot
cp /mnt/fentuale/appdata/tau-site/guestbook/guestbook.db \
   ~/backups/guestbook-$(date +%F).db

# or have whatever you use for everything else
# (borg, restic, rsnapshot, …) cover /mnt/fentuale/appdata/
```

SQLite WAL files (`*.db-shm`, `*.db-wal`) can be safely included or
excluded — they're internal journaling, and the main `.db` is
self-consistent because the API runs `journal_mode = WAL`.

### Site content

Everything else is in the git repo at `/docker/tau-site/`. Commit and
push periodically. The repo IS the backup for content.

---

## Disaster recovery

If goathouse vanishes:

1. Bring up a new host with Docker + the `traefik-net` external network +
   the same `tau` user.
2. `git clone` the project to `/docker/tau-site/`.
3. Restore the guestbook DB to
   `/mnt/fentuale/appdata/tau-site/guestbook/guestbook.db`.
4. `docker compose up -d --build`.
5. Point DNS for `tau.htcusainc.info` at the new host.

Total content loss in this scenario is zero — site content is in git,
guestbook is the only stateful piece and is in the backup.

---

## What the laptop is good for

* Editing React components / Tailwind / shrines HTML.
* Running `pnpm dev` to iterate on UI changes.
* Running `pnpm build` as a sanity check before pushing.
* It is **not** the source of truth for content files. Edit content on
  the server.

When working on the laptop and ready to deploy, the canonical move is
SSH into goathouse and re-do the edits via `tau` there. If you must
push files, sync only the *specific* files you changed (not whole
directories) so you don't clobber the server's newer content.

---

## See also

* [ARCHITECTURE.md](./ARCHITECTURE.md) — why this topology, not something else
* [API.md](./API.md) — guestbook-api details
* [CLI.md](./CLI.md) — `tau publish` and the rest of the CLI
