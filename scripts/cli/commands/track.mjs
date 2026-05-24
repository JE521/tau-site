/* tau track — music files under public/music/. */

import { existsSync, mkdirSync, copyFileSync, unlinkSync, readdirSync, statSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { fromRoot } from "../lib/data.mjs";
import { ask, confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const ALLOWED = /\.(mp3|ogg|wav|flac|m4a)$/i;
const DIR = () => fromRoot("public", "music");

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":     return cmdAdd(rest[0]);
    case "delete":
    case "rm":      return cmdDelete(rest[0]);
    case "list":    return cmdList();
    default:        printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau track")} — music files

  ${c.cyan("add")} ${c.muted("<file>")}      copy an audio file into public/music/
  ${c.cyan("delete")} ${c.muted("<name>")}   remove a track
  ${c.cyan("list")}             list every track
`);
}

async function cmdAdd(src) {
  if (!src) { fail("usage: tau track add <file>"); return; }
  const abs = resolve(process.cwd(), src);
  if (!existsSync(abs)) { fail(`file not found: ${src}`); return; }
  if (!ALLOWED.test(abs)) { fail(`unsupported file type. allowed: mp3, ogg, wav, flac, m4a`); return; }

  mkdirSync(DIR(), { recursive: true });

  let name = basename(abs);
  const target = fromRoot("public", "music", name);
  if (existsSync(target)) {
    const overwrite = await confirm(`${name} already exists. overwrite?`, false);
    if (!overwrite) {
      const renameTo = await ask("new filename", { default: name.replace(extname(name), "-2" + extname(name)) });
      if (!renameTo) { info("aborted."); return; }
      name = renameTo;
    }
  }
  copyFileSync(abs, fromRoot("public", "music", name));
  ok(`added public/music/${c.purple(name)}`);
}

async function cmdDelete(name) {
  if (!name) { fail("usage: tau track delete <name>"); return; }
  const target = fromRoot("public", "music", name);
  if (!existsSync(target)) { fail(`no such track: ${name}`); return; }
  const yes = await confirm(`delete public/music/${name}?`, false);
  if (!yes) { info("aborted."); return; }
  unlinkSync(target);
  ok(`deleted ${name}`);
}

function cmdList() {
  const dir = DIR();
  if (!existsSync(dir)) { println(c.muted("(no music yet)")); return; }
  const files = readdirSync(dir).filter((f) => ALLOWED.test(f)).sort();
  if (files.length === 0) { println(c.muted("(no music yet)")); return; }
  for (const f of files) {
    const size = statSync(fromRoot("public", "music", f)).size;
    println(`  ${c.muted("·")} ${f}  ${c.muted("(" + humanSize(size) + ")")}`);
  }
}

function humanSize(n) {
  if (n < 1024) return n + "B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + "KB";
  return (n / 1024 / 1024).toFixed(1) + "MB";
}
