/* tau album — gallery album folders under public/images/. */

import { existsSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { fromRoot, slugify } from "../lib/data.mjs";
import { reindexAlbums } from "../lib/reindex.mjs";
import { confirm, c, println, ok, fail, info } from "../lib/io.mjs";

export async function run([sub, ...rest]) {
  switch (sub) {
    case "new":
    case "add":    return cmdNew(rest[0]);
    case "list":   return cmdList();
    case "delete":
    case "rm":     return cmdDelete(rest[0]);
    default:       printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau album")} — gallery album folders

  ${c.cyan("new")} ${c.muted("<slug>")}       create public/images/<slug>/
  ${c.cyan("list")}              list every album and its photo count
  ${c.cyan("delete")} ${c.muted("<slug>")}    remove an empty album (won't delete photos)
`);
}

function cmdNew(input) {
  if (!input) { fail("usage: tau album new <slug>"); return; }
  const slug = slugify(input);
  const dir = fromRoot("public", "images", slug);
  if (existsSync(dir)) { fail(`already exists: ${slug}`); return; }
  mkdirSync(dir, { recursive: true });
  reindexAlbums();
  ok(`created public/images/${c.purple(slug)}/`);
  info("dropdown re-indexed. drop photos in, then refresh.");
}

function cmdList() {
  const root = fromRoot("public", "images");
  if (!existsSync(root)) { println(c.muted("(no albums yet)")); return; }
  const albums = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  if (albums.length === 0) { println(c.muted("(no albums yet)")); return; }
  for (const a of albums) {
    const count = readdirSync(fromRoot("public", "images", a)).filter((f) => !f.startsWith(".")).length;
    println(`  ${c.purple(a.padEnd(20))}  ${c.muted(String(count) + " photo" + (count === 1 ? "" : "s"))}`);
  }
}

async function cmdDelete(slug) {
  if (!slug) { fail("usage: tau album delete <slug>"); return; }
  const dir = fromRoot("public", "images", slug);
  if (!existsSync(dir)) { fail(`no such album: ${slug}`); return; }
  const photos = readdirSync(dir).filter((f) => !f.startsWith("."));
  if (photos.length > 0) {
    fail(`album "${slug}" still has ${photos.length} photo(s). delete those first with \`tau photo delete\`.`);
    return;
  }
  const yes = await confirm(`delete empty album "${slug}"?`, false);
  if (!yes) { info("aborted."); return; }
  rmSync(dir, { recursive: true, force: true });
  reindexAlbums();
  ok(`deleted album ${slug}`);
}
