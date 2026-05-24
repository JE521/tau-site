/* tau publish — push edits live.
 *
 * Detects whether docker compose is available locally and acts accordingly:
 *
 *   • If a docker-compose.yml is here AND `docker compose` works,
 *     rebuilds the tau-site image and restarts the container. This is the
 *     normal flow on the goathouse server where the site is deployed.
 *
 *   • If no docker compose available (e.g. on a laptop, where you'd then
 *     rsync over and rebuild on the server), runs `pnpm build` as a
 *     local sanity check and prints the deploy steps for you to run by
 *     hand or via an alias.
 *
 * The actual data files were already edited by whatever CLI command you ran
 * just before this. Publish just makes those edits visible to visitors.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fromRoot } from "../lib/data.mjs";
import { confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const SITE_SERVICE = "tau-site";

export async function run() {
  const composeFile = fromRoot("docker-compose.yml");
  const dockerOk    = spawnSync("docker", ["compose", "version"], { stdio: "pipe" }).status === 0;

  if (existsSync(composeFile) && dockerOk) {
    return runDockerPublish();
  }
  return runLocalSanityBuild();
}

/* ── server / docker host ─────────────────────────────────────────────────── */
function runDockerPublish() {
  println(c.muted(`→ docker compose build ${SITE_SERVICE}`));
  const b = spawnSync(
    "docker",
    ["compose", "build", SITE_SERVICE],
    { cwd: fromRoot(), stdio: "inherit" }
  );
  if (b.status !== 0) {
    fail("docker build failed. fix the errors above and try again.");
    return;
  }

  println(c.muted(`→ docker compose up -d ${SITE_SERVICE}`));
  const u = spawnSync(
    "docker",
    ["compose", "up", "-d", SITE_SERVICE],
    { cwd: fromRoot(), stdio: "inherit" }
  );
  if (u.status !== 0) {
    fail("docker up failed.");
    return;
  }
  ok("site rebuilt and redeployed.");
  info("note: only the static-site container was touched. the guestbook-api keeps running.");
  info("if you edited guestbook-api code, also: docker compose build tau-site-api && docker compose up -d tau-site-api");
}

/* ── laptop / dev machine fallback ────────────────────────────────────────── */
async function runLocalSanityBuild() {
  info("no docker compose here — running a local sanity build instead.");

  const pnpm = spawnSync("pnpm", ["--version"], { stdio: "pipe" }).status === 0;
  if (!pnpm) {
    fail("pnpm not found locally either. install Node + corepack to use this command on this machine.");
    return;
  }

  const result = spawnSync("pnpm", ["build"], { cwd: fromRoot(), stdio: "inherit" });
  if (result.status !== 0) {
    fail("build failed locally. fix the errors above and try again.");
    return;
  }
  ok("local static export ready in out/.");
  println("");
  info("to push this live, sync to the server and rebuild over there:");
  println(c.muted("  rsync -av --delete \\"));
  println(c.muted("    --exclude node_modules --exclude .next --exclude out \\"));
  println(c.muted("    --exclude .env.local --exclude guestbook-api/data/ --exclude .git \\"));
  println(c.muted("    ./ tau@goathouse:/docker/tau-site/"));
  println(c.muted("  ssh tau@goathouse 'cd /docker/tau-site && docker compose build tau-site && docker compose up -d tau-site'"));
}
