/* tau video — featured videos on /videos. */

import { readJson, writeJson } from "../lib/data.mjs";
import { ask, confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const FILE = "src/data/featured-videos.json";
const load = () => readJson(FILE);
const save = (d) => writeJson(FILE, d);

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":    return cmdAdd();
    case "list":   return cmdList();
    case "edit":   return cmdEdit(Number(rest[0]));
    case "delete":
    case "rm":     return cmdDelete(Number(rest[0]));
    default:       printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau video")} — featured videos

  ${c.cyan("add")}                        add a video (prompts for title/url/note)
  ${c.cyan("list")}                       list every video with index
  ${c.cyan("edit")} ${c.muted("<n>")}                    edit video #n
  ${c.cyan("delete")} ${c.muted("<n>")}                  remove video #n

videos before index ${c.muted("FEATURED_LIMIT")} (5) show on /videos; the rest
spill into /videos/archive.
`);
}

async function cmdAdd() {
  const videos = load();
  const title = await ask("title", { required: true });
  const url   = await ask("url",   { required: true });
  const note  = await ask("note (a short reason it's worth watching)", { required: true });
  videos.unshift({ title, url, note });
  save(videos);
  ok(`added "${title}" at position 1`);
}

function cmdList() {
  const videos = load();
  if (videos.length === 0) { println(c.muted("(no videos yet)")); return; }
  videos.forEach((v, i) => {
    const tag = i < 5 ? c.pink("featured") : c.muted("archive ");
    println(`${tag}  ${c.cyan("#" + String(i + 1).padStart(2, "0"))}  ${v.title}`);
    println(`            ${c.muted(v.url)}`);
  });
}

async function cmdEdit(n) {
  const videos = load();
  if (!Number.isInteger(n) || n < 1 || n > videos.length) {
    fail(`usage: tau video edit <n>  (n must be 1..${videos.length})`); return;
  }
  const v = videos[n - 1];
  v.title = await ask("title", { default: v.title });
  v.url   = await ask("url",   { default: v.url   });
  v.note  = await ask("note",  { default: v.note  });
  save(videos);
  ok(`updated #${n}`);
}

async function cmdDelete(n) {
  const videos = load();
  if (!Number.isInteger(n) || n < 1 || n > videos.length) {
    fail(`usage: tau video delete <n>  (n must be 1..${videos.length})`); return;
  }
  const v = videos[n - 1];
  const yes = await confirm(`delete "${v.title}"?`, false);
  if (!yes) { info("aborted."); return; }
  videos.splice(n - 1, 1);
  save(videos);
  ok(`deleted #${n}`);
}
