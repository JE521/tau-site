# ─────────────────────────────────────────────────────────────────────────────
# guestbook-api Dockerfile
#
# Single-stage on node:22-alpine. The alpine base needs python+make+g++ to
# build better-sqlite3's native binding; we install those, install deps, then
# `apk del` the build deps to keep the runtime image small.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine

WORKDIR /app

# native build tools for better-sqlite3
RUN apk add --no-cache --virtual .build-deps python3 make g++

COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force

# clean up build deps now that the native binding is compiled
RUN apk del .build-deps

COPY src     ./src
COPY scripts ./scripts

# Sqlite db lives here, mounted as a docker volume in compose
RUN mkdir -p /data
ENV DB_PATH=/data/guestbook.db
ENV PORT=3001

EXPOSE 3001

# Unprivileged user. The node:22-alpine base image already ships a `node`
# user at uid 1000 / gid 1000 — which conveniently matches the host's tau
# user (so the bind-mounted /data is writable with no host-side chown).
# We just chown the app's working dirs over to it and switch.
RUN chown -R node:node /app /data
USER node

CMD ["node", "src/server.js"]
