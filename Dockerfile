# ─────────────────────────────────────────────────────────────────────────────
# tau-site — multi-stage build
#
# Stage 1 (build):  node:22-alpine, install + next build → produces out/
# Stage 2 (serve):  nginx:alpine, serves the static files
#
# The runtime image has no Node, no source — just nginx + the compiled HTML.
# Tiny and tamper-resistant.
# ─────────────────────────────────────────────────────────────────────────────

# ─── build stage ─────────────────────────────────────────────────────────────
FROM node:22-alpine AS build

# pnpm comes via corepack
RUN corepack enable

WORKDIR /app

# install deps first (cached separately from source changes)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# now bring in everything else and build
COPY . .
RUN pnpm prebuild && pnpm build

# ─── runtime stage ───────────────────────────────────────────────────────────
FROM nginx:alpine AS runtime

# copy compiled site
COPY --from=build /app/out /usr/share/nginx/html

# our nginx server block
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# nginx:alpine entrypoint already runs nginx in foreground
