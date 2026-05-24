/* tau shrine — scaffold / list / delete shrine HTML files. */

import { existsSync, readFileSync, writeFileSync, unlinkSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fromRoot, slugify } from "../lib/data.mjs";
import { reindexShrines } from "../lib/reindex.mjs";
import { confirm, c, println, ok, fail, info } from "../lib/io.mjs";

const SHRINE_DIR = fromRoot("public", "shrine");
const TEMPLATE   = fromRoot("public", "shrine", "_template.html");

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
${c.bold("tau shrine")} — raw HTML shrines under public/shrine/

  ${c.cyan("new")} ${c.muted("<slug>")}         copy the template to public/shrine/<slug>.html
  ${c.cyan("list")}              list every shrine
  ${c.cyan("delete")} ${c.muted("<slug>")}      remove a shrine file (confirm prompted)

after adding or removing, run ${c.purple("pnpm tau publish")} (or any build)
so the nav re-indexes.
`);
}

async function cmdNew(slugInput) {
  if (!slugInput) { fail("usage: tau shrine new <slug>"); return; }
  const slug = slugify(slugInput);
  const target = fromRoot("public", "shrine", `${slug}.html`);
  if (existsSync(target)) { fail(`already exists: public/shrine/${slug}.html`); return; }
  if (!existsSync(TEMPLATE)) { fail(`template missing: public/shrine/_template.html`); return; }

  // copy template and replace the "example" labels with the new slug
  const tpl = readFileSync(TEMPLATE, "utf8")
    .replace(/\bexample\b/g, slug)
    .replace("shrine: example.", `shrine: ${slug.replace(/-/g, " ")}.`);
  writeFileSync(target, tpl);
  ok(`created public/shrine/${c.purple(slug + ".html")}`);

  // refresh shrines.json so the Nav picks up the new entry on next render
  reindexShrines();
  info("dropdown re-indexed. if dev is running, just refresh.");

  const openIt = await confirm(`open it in $EDITOR now?`, false);
  if (openIt) {
    const ed = process.env.EDITOR || "nano";
    spawnSync(ed, [target], { stdio: "inherit" });
  }
}

function cmdList() {
  if (!existsSync(SHRINE_DIR)) { println(c.muted("(no shrine directory)")); return; }
  const files = readdirSync(SHRINE_DIR)
    .filter((f) => f.endsWith(".html") && f !== "_template.html");
  if (files.length === 0) { println(c.muted("(no shrines yet)")); return; }
  for (const f of files.sort()) {
    println(`  ${c.purple(f.padEnd(28))}  ${c.muted("/shrine/" + f)}`);
  }
}

async function cmdDelete(slug) {
  if (!slug) { fail("usage: tau shrine delete <slug>"); return; }
  const target = fromRoot("public", "shrine", `${slug}.html`);
  if (!existsSync(target)) { fail(`no such shrine: ${slug}`); return; }
  const yes = await confirm(`delete public/shrine/${slug}.html?`, false);
  if (!yes) { info("aborted."); return; }
  unlinkSync(target);
  reindexShrines();
  ok(`deleted ${slug}`);
  info("dropdown re-indexed. if dev is running, just refresh.");
}
