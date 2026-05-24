/* tau photo — add or remove gallery photos. */

import { existsSync, mkdirSync, copyFileSync, unlinkSync, readdirSync, statSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { fromRoot } from "../lib/data.mjs";
import { reindexAlbums } from "../lib/reindex.mjs";
import { ask, confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const ALLOWED = /\.(jpe?g|png|gif|webp|avif)$/i;

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":     return cmdAdd(rest[0], rest[1]);
    case "delete":
    case "rm":      return cmdDelete(rest[0], rest[1]);
    case "list":    return cmdList(rest[0]);
    default:        printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau photo")} — gallery photos

  ${c.cyan("add")} ${c.muted("<file> <album>")}     copy a file into public/images/<album>/
  ${c.cyan("delete")} ${c.muted("<album> <name>")}  remove a photo from an album
  ${c.cyan("list")} ${c.muted("[album]")}            list photos (all albums or one)
`);
}

async function cmdAdd(src, album) {
  if (!src || !album) { fail("usage: tau photo add <file> <album>"); return; }
  const abs = resolve(process.cwd(), src);
  if (!existsSync(abs)) { fail(`file not found: ${src}`); return; }
  if (!ALLOWED.test(abs)) { fail(`unsupported file type. allowed: jpg, png, gif, webp, avif`); return; }

  const dir = fromRoot("public", "images", album);
  mkdirSync(dir, { recursive: true });

  let name = basename(abs);
  const target = fromRoot("public", "images", album, name);
  if (existsSync(target)) {
    const overwrite = await confirm(`${name} already exists in ${album}. overwrite?`, false);
    if (!overwrite) {
      const renameTo = await ask("new filename", { default: name.replace(extname(name), "-2" + extname(name)) });
      if (!renameTo) { info("aborted."); return; }
      name = renameTo;
    }
  }

  copyFileSync(abs, fromRoot("public", "images", album, name));
  reindexAlbums();
  ok(`added public/images/${c.purple(album)}/${c.cyan(name)}`);
}

async function cmdDelete(album, name) {
  if (!album || !name) { fail("usage: tau photo delete <album> <name>"); return; }
  const target = fromRoot("public", "images", album, name);
  if (!existsSync(target)) { fail(`no such photo: ${album}/${name}`); return; }
  const yes = await confirm(`delete public/images/${album}/${name}?`, false);
  if (!yes) { info("aborted."); return; }
  unlinkSync(target);
  reindexAlbums();
  ok(`deleted ${album}/${name}`);
}

function cmdList(album) {
  const root = fromRoot("public", "images");
  if (!existsSync(root)) { println(c.muted("(no images directory)")); return; }
  const albums = album
    ? [album]
    : readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const a of albums) {
    const dir = fromRoot("public", "images", a);
    if (!existsSync(dir)) { fail(`no such album: ${a}`); continue; }
    const files = readdirSync(dir).filter((f) => ALLOWED.test(f)).sort();
    println(c.bold(c.pink(`/${a}`)) + c.muted(`  (${files.length})`));
    for (const f of files) {
      const size = statSync(fromRoot("public", "images", a, f)).size;
      println(`  ${c.muted("·")} ${f}  ${c.muted("(" + humanSize(size) + ")")}`);
    }
  }
}

function humanSize(n) {
  if (n < 1024) return n + "B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + "KB";
  return (n / 1024 / 1024).toFixed(1) + "MB";
}
