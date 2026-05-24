#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────────
 * tau — content CLI for tau-site.
 *
 * Usage:   pnpm tau <command> [subcommand] [args...]
 *
 * The CLI edits JSON data files under src/data/ and folders under public/.
 * Site code reads from those same files, so a change becomes visible after
 * the next build.
 *
 * Run `pnpm tau help` to see every command.
 *
 * Adding a new command: drop a .mjs file in scripts/cli/commands/ that
 * exports `{ help, run }`, then register it in COMMANDS below.
 * ───────────────────────────────────────────────────────────────────────────── */

import { closeRl, c, println, fail } from "./lib/io.mjs";

const COMMANDS = {
  post:      () => import("./commands/post.mjs"),
  project:   () => import("./commands/project.mjs"),
  now:       () => import("./commands/now.mjs"),
  video:     () => import("./commands/video.mjs"),
  channel:   () => import("./commands/channel.mjs"),
  watching:  () => import("./commands/watching.mjs"),
  shrine:    () => import("./commands/shrine.mjs"),
  photo:     () => import("./commands/photo.mjs"),
  album:     () => import("./commands/album.mjs"),
  track:     () => import("./commands/track.mjs"),
  link:      () => import("./commands/link.mjs"),
  social:    () => import("./commands/social.mjs"),
  button:    () => import("./commands/button.mjs"),
  publish:   () => import("./commands/publish.mjs"),
};

const [cmd, ...rest] = process.argv.slice(2);

async function run() {
  if (!cmd || cmd === "help" || cmd === "-h" || cmd === "--help") {
    printHelp();
    return;
  }

  const loader = COMMANDS[cmd];
  if (!loader) {
    fail(`unknown command: ${cmd}`);
    printHelp();
    process.exit(1);
  }

  const mod = await loader();
  if (typeof mod.run !== "function") {
    fail(`command ${cmd} is missing a run() export`);
    process.exit(2);
  }

  try {
    await mod.run(rest);
  } catch (e) {
    fail(e?.message || String(e));
    if (process.env.TAU_DEBUG) console.error(e);
    process.exit(1);
  }
}

function printHelp() {
  println("");
  println(c.bold(c.pink("tau")) + c.muted(" — content CLI for tau-site"));
  println("");
  println("usage:  " + c.purple("pnpm tau") + c.muted(" <command> [args...]"));
  println("");
  println(c.bold("commands"));
  const lines = [
    ["post",      "add / list / edit / delete  blog posts (home feed)"],
    ["project",   "add / list / edit / status / progress / delete"],
    ["now",       "edit the /now page sections"],
    ["video",     "featured videos: add / list / edit / delete"],
    ["channel",   "youtube channels: add / list / delete"],
    ["watching",  "entertainment buckets: add / remove / list"],
    ["shrine",    "shrines: new / delete / list"],
    ["album",     "gallery albums: new / delete"],
    ["photo",     "gallery photos: add / delete"],
    ["track",     "music tracks: add / delete / list"],
    ["link",      "outbound links + groups: add / remove / group ..."],
    ["social",    "social network profiles: add / remove"],
    ["button",    "88×31 buttons: add / remove"],
    ["publish",   "rebuild the static site (and reload docker if running)"],
  ];
  const w = Math.max(...lines.map((l) => l[0].length));
  for (const [name, desc] of lines) {
    println("  " + c.cyan(name.padEnd(w)) + "   " + desc);
  }
  println("");
  println(c.muted("run any command with --help for its own usage."));
  println("");
}

run().finally(() => closeRl());
