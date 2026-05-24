/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/cli/lib/reindex.mjs
 *
 * Run the on-disk → JSON indexers from inside CLI commands. So when you
 * `tau shrine new` or `tau album new`, the matching index file refreshes
 * immediately and the dev server's hot-reload picks up the change without
 * needing a full `pnpm build`.
 *
 * Each kind is independent — only call what you actually mutated.
 * ───────────────────────────────────────────────────────────────────────────── */

import { spawnSync } from "node:child_process";
import { fromRoot } from "./data.mjs";

function run(script) {
  const r = spawnSync("node", [`scripts/${script}`], {
    cwd: fromRoot(),
    stdio: "pipe",
  });
  if (r.status !== 0) {
    // Don't crash the CLI on a re-index failure — just warn.
    process.stderr.write(`(reindex: ${script} exited with ${r.status})\n`);
  }
}

export function reindexShrines() { run("index-shrines.mjs"); }
export function reindexAlbums()  { run("index-albums.mjs");  }
