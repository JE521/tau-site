/* tau link — outbound links + their group headings on /links. */

import { readJson, writeJson } from "../lib/data.mjs";
import { ask, confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const FILE = "src/data/links.json";
const load = () => readJson(FILE);
const save = (d) => writeJson(FILE, d);

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":     return cmdAdd(rest);
    case "remove":
    case "rm":      return cmdRemove(rest);
    case "list":    return cmdList();
    case "group":   return cmdGroup(rest);
    default:        printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau link")} — outbound links on /links

  ${c.cyan("add")} ${c.muted("\"<group>\" \"<label>\" <url> [note]")}
        add a link to a group (group must exist; create with link group new)
  ${c.cyan("remove")} ${c.muted("\"<group>\" \"<label>\"")}
        remove a link by label
  ${c.cyan("list")}
        list every group + link
  ${c.cyan("group new")} ${c.muted("\"<heading>\"")}
  ${c.cyan("group remove")} ${c.muted("\"<heading>\"")}
`);
}

async function cmdAdd([group, label, url, ...noteParts]) {
  if (!group || !label || !url) { fail('usage: tau link add "<group>" "<label>" <url> [note]'); return; }
  const groups = load();
  const g = groups.find((x) => x.heading === group);
  if (!g) { fail(`no such group: "${group}". make it with \`tau link group new\`.`); return; }
  const note = noteParts.join(" ").trim();
  const link = { label, url };
  if (note) link.note = note;
  g.items.push(link);
  save(groups);
  ok(`added "${label}" to ${c.cyan(group)}`);
}

async function cmdRemove([group, label]) {
  if (!group || !label) { fail('usage: tau link remove "<group>" "<label>"'); return; }
  const groups = load();
  const g = groups.find((x) => x.heading === group);
  if (!g) { fail(`no such group: "${group}"`); return; }
  const i = g.items.findIndex((it) => it.label === label);
  if (i < 0) { fail(`no link labeled "${label}" in "${group}"`); return; }
  const yes = await confirm(`remove "${label}" from "${group}"?`, false);
  if (!yes) { info("aborted."); return; }
  g.items.splice(i, 1);
  save(groups);
  ok(`removed`);
}

function cmdList() {
  const groups = load();
  for (const g of groups) {
    println(c.bold(c.pink(g.heading)));
    for (const it of g.items) {
      println(`  ${c.purple("→")} ${it.label}  ${c.muted(it.url)}`);
      if (it.note) println(`    ${c.muted(it.note)}`);
    }
    println("");
  }
}

async function cmdGroup([sub, ...rest]) {
  if (sub === "new" || sub === "add") {
    const heading = rest.join(" ").trim();
    if (!heading) { fail('usage: tau link group new "<heading>"'); return; }
    const groups = load();
    if (groups.some((g) => g.heading === heading)) { fail(`group already exists: "${heading}"`); return; }
    groups.push({ heading, items: [] });
    save(groups);
    ok(`added group ${c.cyan(heading)}`);
  } else if (sub === "remove" || sub === "rm") {
    const heading = rest.join(" ").trim();
    if (!heading) { fail('usage: tau link group remove "<heading>"'); return; }
    const groups = load();
    const i = groups.findIndex((g) => g.heading === heading);
    if (i < 0) { fail(`no such group: "${heading}"`); return; }
    if (groups[i].items.length > 0) {
      fail(`group "${heading}" still has ${groups[i].items.length} link(s). remove those first.`); return;
    }
    const yes = await confirm(`remove empty group "${heading}"?`, false);
    if (!yes) { info("aborted."); return; }
    groups.splice(i, 1);
    save(groups);
    ok(`removed group`);
  } else {
    fail("usage: tau link group new|remove \"<heading>\"");
  }
}
