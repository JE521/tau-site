/* tau watching — manage entertainment buckets.
 *
 * Usage:
 *   tau watching add    <medium> <bucket> "<entry>"
 *   tau watching remove <medium> <bucket> "<entry>"
 *   tau watching move   <medium> <from-bucket> <to-bucket> "<entry>"
 *   tau watching list   [medium] [bucket]
 *
 * medium = shows | games | books | movies
 * bucket = currently | favorites | backlog
 *
 * "move" is convenient for the common "currently → favorites" path when
 * you finish something you loved (or "currently → completed-archive" later).
 */

import { readJson, writeJson } from "../lib/data.mjs";
import { c, println, ok, fail } from "../lib/io.mjs";

const FILE = "src/data/entertainment.json";
const MEDIA   = ["shows", "games", "books", "movies"];
const BUCKETS = ["currently", "favorites", "backlog", "completed"];

const load = () => readJson(FILE);
const save = (d) => writeJson(FILE, d);

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":    return cmdAdd(rest);
    case "remove":
    case "rm":     return cmdRemove(rest);
    case "move":   return cmdMove(rest);
    case "list":   return cmdList(rest);
    default:       printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau watching")} — entertainment buckets

  ${c.cyan("add")} ${c.muted("<medium> <bucket> \"<entry>\"")}
  ${c.cyan("remove")} ${c.muted("<medium> <bucket> \"<entry>\"")}
  ${c.cyan("move")} ${c.muted("<medium> <from> <to> \"<entry>\"")}
  ${c.cyan("list")} ${c.muted("[medium] [bucket]")}

  medium: ${MEDIA.join(" | ")}
  bucket: ${BUCKETS.join(" | ")}

examples:
  pnpm tau watching add shows currently "vinland saga"
  pnpm tau watching move books currently favorites "berserk vol. 39"
  pnpm tau watching remove games backlog "tunic"
  pnpm tau watching list
  pnpm tau watching list shows
`);
}

function validate(medium, bucket) {
  if (!MEDIA.includes(medium))   throw new Error(`medium must be one of: ${MEDIA.join(", ")}`);
  if (!BUCKETS.includes(bucket)) throw new Error(`bucket must be one of: ${BUCKETS.join(", ")}`);
}

function cmdAdd(args) {
  const [medium, bucket, ...entryParts] = args;
  const entry = entryParts.join(" ").trim();
  if (!medium || !bucket || !entry) { fail('usage: tau watching add <medium> <bucket> "<entry>"'); return; }
  validate(medium, bucket);
  const data = load();
  if (data[medium][bucket].includes(entry)) { fail(`"${entry}" already in ${medium}/${bucket}`); return; }
  data[medium][bucket].push(entry);
  save(data);
  ok(`added to ${c.cyan(medium + "/" + bucket)}: ${entry}`);
}

function cmdRemove(args) {
  const [medium, bucket, ...entryParts] = args;
  const entry = entryParts.join(" ").trim();
  if (!medium || !bucket || !entry) { fail('usage: tau watching remove <medium> <bucket> "<entry>"'); return; }
  validate(medium, bucket);
  const data = load();
  const arr = data[medium][bucket];
  const i = arr.findIndex((e) => e === entry || e.toLowerCase() === entry.toLowerCase());
  if (i < 0) { fail(`not found in ${medium}/${bucket}: ${entry}`); return; }
  const [removed] = arr.splice(i, 1);
  save(data);
  ok(`removed from ${c.cyan(medium + "/" + bucket)}: ${removed}`);
}

function cmdMove(args) {
  const [medium, from, to, ...entryParts] = args;
  const entry = entryParts.join(" ").trim();
  if (!medium || !from || !to || !entry) {
    fail('usage: tau watching move <medium> <from> <to> "<entry>"'); return;
  }
  validate(medium, from);
  validate(medium, to);
  const data = load();
  const src = data[medium][from];
  const i = src.findIndex((e) => e === entry || e.toLowerCase() === entry.toLowerCase());
  if (i < 0) { fail(`not found in ${medium}/${from}: ${entry}`); return; }
  const [moved] = src.splice(i, 1);
  if (!data[medium][to].includes(moved)) data[medium][to].push(moved);
  save(data);
  ok(`${c.cyan(medium)}: "${moved}" ${c.muted(from)} → ${c.pink(to)}`);
}

function cmdList([medium, bucket]) {
  const data = load();
  const mediaList   = medium ? [medium] : MEDIA;
  const bucketList  = bucket ? [bucket] : BUCKETS;
  for (const m of mediaList) {
    if (!MEDIA.includes(m)) { fail(`unknown medium: ${m}`); continue; }
    println(c.bold(c.pink(m)));
    for (const b of bucketList) {
      if (!BUCKETS.includes(b)) continue;
      const arr = data[m][b];
      println(`  ${c.cyan(b.padEnd(10))} (${arr.length})`);
      for (const e of arr) println(`     ${c.muted("·")} ${e}`);
    }
    println("");
  }
}
