/* tau button — 88×31 button wall on /links. */

import { readJson, writeJson } from "../lib/data.mjs";
import { c, println, ok, fail, info, confirm } from "../lib/io.mjs";

const FILE = "src/data/buttons.json";
const load = () => readJson(FILE);
const save = (d) => writeJson(FILE, d);

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":     return cmdAdd(rest);
    case "remove":
    case "rm":      return cmdRemove(rest);
    case "list":    return cmdList();
    default:        printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau button")} — 88×31 site buttons

  ${c.cyan("add")} ${c.muted("<alt> <image-path> <url>")}
        e.g. tau button add "neocities" /blinkies/neocities.gif https://neocities.org
        image path is the public URL (must start with /); drop the GIF in
        public/blinkies/ first
  ${c.cyan("remove")} ${c.muted("<alt>")}     remove by alt text
  ${c.cyan("list")}
`);
}

function cmdAdd([alt, image, url]) {
  if (!alt || !image || !url) { fail('usage: tau button add "<alt>" <image> <url>'); return; }
  const items = load();
  items.push({ alt, image, url });
  save(items);
  ok(`added ${c.cyan(alt)}`);
}

async function cmdRemove([alt]) {
  if (!alt) { fail("usage: tau button remove <alt>"); return; }
  const items = load();
  const i = items.findIndex((b) => b.alt === alt);
  if (i < 0) { fail(`no such button: ${alt}`); return; }
  const yes = await confirm(`remove "${alt}"?`, false);
  if (!yes) { info("aborted."); return; }
  items.splice(i, 1);
  save(items);
  ok(`removed`);
}

function cmdList() {
  const items = load();
  for (const b of items) {
    println(`  ${c.cyan(b.alt.padEnd(20))}  ${c.muted(b.image.padEnd(36))}  ${b.url}`);
  }
}
