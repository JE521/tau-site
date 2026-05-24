/* tau social — entries on /socials. */

import { readJson, writeJson } from "../lib/data.mjs";
import { confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const FILE = "src/data/socials.json";
const load = () => readJson(FILE);
const save = (d) => writeJson(FILE, d);

const ICON_KEYS = [
  "github", "mastodon", "bandcamp", "matrix", "email", "rss",
  "discord", "youtube", "soundcloud", "globe",
];

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":     return cmdAdd(rest);
    case "remove":
    case "rm":      return cmdRemove(rest[0]);
    case "list":    return cmdList();
    default:        printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau social")} — social-network profiles

  ${c.cyan("add")} ${c.muted("<label> <handle> <url> <icon>")}
        icon must be one of: ${ICON_KEYS.join(", ")}
        (extend by adding to src/components/SocialIcon.tsx)
  ${c.cyan("remove")} ${c.muted("<label>")}
  ${c.cyan("list")}
`);
}

function cmdAdd([label, handle, url, icon]) {
  if (!label || !handle || !url || !icon) {
    fail("usage: tau social add <label> <handle> <url> <icon>"); return;
  }
  if (!ICON_KEYS.includes(icon)) {
    fail(`icon must be one of: ${ICON_KEYS.join(", ")}`); return;
  }
  const socials = load();
  if (socials.some((s) => s.label === label)) { fail(`a social named "${label}" already exists`); return; }
  socials.push({ label, handle, url, icon });
  save(socials);
  ok(`added ${c.cyan(label)}`);
}

async function cmdRemove(label) {
  if (!label) { fail("usage: tau social remove <label>"); return; }
  const socials = load();
  const i = socials.findIndex((s) => s.label === label);
  if (i < 0) { fail(`no such social: ${label}`); return; }
  const yes = await confirm(`remove "${label}"?`, false);
  if (!yes) { info("aborted."); return; }
  socials.splice(i, 1);
  save(socials);
  ok(`removed`);
}

function cmdList() {
  const socials = load();
  for (const s of socials) {
    println(`  ${c.cyan(s.label.padEnd(12))}  ${c.muted(s.icon.padEnd(12))}  ${s.handle}  ${c.muted(s.url)}`);
  }
}
