/* tau channel — YouTube channels for /videos. */

import { readJson, writeJson } from "../lib/data.mjs";
import { confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const FILE = "src/data/channels.json";

function load() {
  const data = readJson(FILE);
  return { data, channels: data.channels || [] };
}
function save(data, channels) {
  data.channels = channels;
  writeJson(FILE, data);
}

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":    return cmdAdd(rest);
    case "list":   return cmdList();
    case "delete":
    case "rm":     return cmdDelete(rest.join(" "));
    default:       printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau channel")} — youtube channels on /videos

  ${c.cyan("add")} ${c.muted("\"<name>\" <url> [id]")}
        add a channel
        ${c.muted("<name>")}    display label (quote it if it has spaces)
        ${c.muted("<url>")}     where clicking the name takes you (opens in new tab)
                  pass "" or - to skip
        ${c.muted("[id]")}      youtube channel id (UCxxx) for the RSS aggregator
                  optional — omit if you don't need rss for this channel

  ${c.cyan("list")}                  list every channel
  ${c.cyan("delete")} ${c.muted("<name>")}       remove a channel (case-insensitive name match)

examples:
  pnpm tau channel add "Big Clive"  https://youtube.com/@bigclive  UCtjmZIPGCY2yMtRRfPSdNzg
  pnpm tau channel add "Switch and Click"  https://youtube.com/@switchandclick
  pnpm tau channel add "8-bit Guy"  -  UCgaTOpaA86yp1G7Yyhsmnpw      ${c.muted("# no clickable link")}
  pnpm tau channel delete "Big Clive"
`);
}

function cmdAdd(args) {
  const [name, urlArg, id] = args;
  if (!name) { fail('usage: tau channel add "<name>" <url> [id]'); return; }
  const { data, channels } = load();
  if (channels.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    fail(`a channel named "${name}" already exists.`); return;
  }
  // treat "" or "-" as "no url"
  const url = (urlArg && urlArg !== "-" && urlArg.trim() !== "") ? urlArg : "";
  const entry = { name };
  if (url) entry.url = url;
  if (id)  entry.id  = id;
  channels.push(entry);
  save(data, channels);
  ok(`added ${c.cyan(name)}` +
     (url ? c.muted(`  url=${url}`) : "") +
     (id  ? c.muted(`  id=${id}`)   : ""));
}

function cmdList() {
  const { channels } = load();
  if (channels.length === 0) { println(c.muted("(no channels yet)")); return; }
  for (const ch of channels) {
    const url = ch.url ? c.purple(ch.url) : c.muted("(no link)");
    const id  = ch.id  ? c.muted(ch.id)   : c.muted("(no rss)");
    println(`  ${c.cyan(ch.name.padEnd(28))}  ${url}`);
    println(`  ${" ".repeat(28)}    ${id}`);
  }
}

async function cmdDelete(name) {
  if (!name) { fail("usage: tau channel delete <name>"); return; }
  const { data, channels } = load();
  const i = channels.findIndex((c) => c.name.toLowerCase() === name.toLowerCase());
  if (i < 0) { fail(`no such channel: ${name}`); return; }
  const yes = await confirm(`delete channel "${channels[i].name}"?`, false);
  if (!yes) { info("aborted."); return; }
  channels.splice(i, 1);
  save(data, channels);
  ok(`deleted ${name}`);
}
