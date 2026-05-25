/* tau project — projects on /projects and /projects/[id]. */

import { readJson, writeJson, slugify, uniqueSlug } from "../lib/data.mjs";
import { ask, askMulti, confirm, editInEditor, pick, c, println, ok, fail, info } from "../lib/io.mjs";
import { iso } from "../lib/dates.mjs";

const FILE = "src/data/projects.json";
const STATUSES = ["in-progress", "backlog", "complete", "shelved"];

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":      return cmdAdd();
    case "list":     return cmdList();
    case "edit":     return cmdEdit(rest[0]);
    case "status":   return cmdStatus(rest[0], rest[1]);
    case "backlog":  return cmdBacklog(rest[0]);
    case "progress": return cmdProgress(rest[0], rest[1]);
    case "link":     return cmdLink(rest);
    case "delete":
    case "rm":       return cmdDelete(rest[0]);
    default:         printHelp(); break;
  }
}

function printHelp() {
  println(`
${c.bold("tau project")} — projects

  ${c.cyan("add")}                            interactive: create a new project
  ${c.cyan("list")}                           list every project with status
  ${c.cyan("edit")} ${c.muted("<id>")}                       open project body in $EDITOR
  ${c.cyan("status")} ${c.muted("<id> <status>")}          change status (${STATUSES.join(" | ")})
  ${c.cyan("backlog")}                        list backlog projects
  ${c.cyan("backlog")} ${c.muted("<id>")}                   shortcut: move <id> to backlog
  ${c.cyan("progress")} ${c.muted("<id> <0-100>")}         change progress %
  ${c.cyan("link add")} ${c.muted("<id> \"<label>\" <url>")}     add an external link (repo, demo, etc.)
  ${c.cyan("link remove")} ${c.muted("<id> \"<label>\"")}       remove a link by label
  ${c.cyan("delete")} ${c.muted("<id>")}                     remove a project
`);
}

const load = () => readJson(FILE);
const save = (data) => writeJson(FILE, data);

async function cmdAdd() {
  const projects = load();
  const ids = new Set(projects.map((p) => p.id));

  const name = await ask("name", { required: true });
  const id = uniqueSlug(slugify(name), ids);
  println(c.muted(`  id = ${id}`));

  const blurb = await ask("blurb (one-line summary)", { required: true });
  const status = await pick("status", STATUSES);
  const progRaw = await ask("progress (0-100)", { default: status === "complete" ? "100" : "0" });
  const progress = Math.max(0, Math.min(100, Number.parseInt(progRaw, 10) || 0));
  const tagsRaw = await ask("tags (comma-separated)");

  const editIt = await confirm("write the long body in $EDITOR?", true);
  const body = editIt
    ? editInEditor("", `project-${id}`).trim()
    : await askMulti("body");

  const project = {
    id, name, blurb, status, progress,
    tags: tagsRaw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    updated: iso(),
    body,
  };

  const wantLinks = await confirm("add external links (repo, demo, etc.)?", false);
  if (wantLinks) {
    const links = [];
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const label = await ask("link label (blank to stop)");
      if (!label) break;
      const url = await ask("link url", { required: true });
      links.push({ label, url });
    }
    if (links.length) project.links = links;
  }

  projects.unshift(project);
  save(projects);
  ok(`added project ${c.purple(id)}`);
}

function cmdList() {
  const projects = load();
  if (projects.length === 0) { println(c.muted("(no projects yet)")); return; }
  for (const p of projects) {
    println(
      c.cyan(p.status.padEnd(12)) + "  " +
      c.purple(p.id.padEnd(28)) + "  " +
      c.muted(String(p.progress).padStart(3) + "%") + "  " +
      p.name
    );
  }
}

async function cmdEdit(id) {
  if (!id) { fail("usage: tau project edit <id>"); return; }
  const projects = load();
  const i = projects.findIndex((p) => p.id === id);
  if (i < 0) { fail(`no such project: ${id}`); return; }
  const p = projects[i];

  println(c.muted(`editing project: ${p.name}`));
  p.name  = await ask("name",  { default: p.name });
  p.blurb = await ask("blurb", { default: p.blurb });

  const newBody = editInEditor(p.body || "", `project-${p.id}`).trim();
  if (newBody) p.body = newBody;

  p.updated = iso();
  projects[i] = p;
  save(projects);
  ok(`updated ${c.purple(id)}`);
}

function cmdStatus(id, status) {
  if (!id || !status) { fail("usage: tau project status <id> <status>"); return; }
  if (!STATUSES.includes(status)) { fail(`status must be one of: ${STATUSES.join(", ")}`); return; }
  const projects = load();
  const p = projects.find((x) => x.id === id);
  if (!p) { fail(`no such project: ${id}`); return; }
  const prev = p.status;
  p.status = status;
  p.updated = iso();
  if (status === "complete") p.progress = 100;
  save(projects);
  ok(`${c.purple(id)}: ${c.muted(prev)} → ${c.pink(status)}`);
}

function cmdProgress(id, raw) {
  if (!id || raw === undefined) { fail("usage: tau project progress <id> <0-100>"); return; }
  const projects = load();
  const p = projects.find((x) => x.id === id);
  if (!p) { fail(`no such project: ${id}`); return; }
  const n = Math.max(0, Math.min(100, Number.parseInt(raw, 10) || 0));
  p.progress = n;
  p.updated = iso();
  save(projects);
  ok(`${c.purple(id)}: progress ${c.cyan(n + "%")}`);
}

async function cmdLink([sub, id, label, ...rest]) {
  if (sub === "add") {
    const url = rest[0];
    if (!id || !label || !url) {
      fail('usage: tau project link add <id> "<label>" <url>'); return;
    }
    const projects = load();
    const p = projects.find((x) => x.id === id);
    if (!p) { fail(`no such project: ${id}`); return; }
    p.links = p.links || [];
    if (p.links.some((l) => l.label === label)) {
      fail(`a link labeled "${label}" already exists on ${id}`); return;
    }
    p.links.push({ label, url });
    p.updated = iso();
    save(projects);
    ok(`added link ${c.cyan(label)} → ${c.muted(url)} on ${c.purple(id)}`);
    return;
  }
  if (sub === "remove" || sub === "rm") {
    if (!id || !label) {
      fail('usage: tau project link remove <id> "<label>"'); return;
    }
    const projects = load();
    const p = projects.find((x) => x.id === id);
    if (!p) { fail(`no such project: ${id}`); return; }
    const arr = p.links || [];
    const i = arr.findIndex((l) => l.label === label);
    if (i < 0) { fail(`no link labeled "${label}" on ${id}`); return; }
    arr.splice(i, 1);
    if (arr.length === 0) delete p.links; else p.links = arr;
    p.updated = iso();
    save(projects);
    ok(`removed link ${c.cyan(label)} from ${c.purple(id)}`);
    return;
  }
  fail("usage: tau project link <add|remove> <id> \"<label>\" [url]");
}

async function cmdDelete(id) {
  if (!id) { fail("usage: tau project delete <id>"); return; }
  const projects = load();
  const i = projects.findIndex((p) => p.id === id);
  if (i < 0) { fail(`no such project: ${id}`); return; }
  const yes = await confirm(`delete project "${projects[i].name}"?`, false);
  if (!yes) { info("aborted."); return; }
  projects.splice(i, 1);
  save(projects);
  ok(`deleted ${c.purple(id)}`);
}

function cmdBacklog(id) {
  // No arg → list every backlog project.
  if (!id) {
    const projects = load();
    const backlog = projects.filter((p) => p.status === "backlog");
    if (backlog.length === 0) {
      println(c.muted("(backlog is empty)"));
      return;
    }
    println(c.bold("backlog:"));
    for (const p of backlog) {
      println(
        "  " + c.purple(p.id.padEnd(28)) + "  " +
        c.muted(String(p.progress).padStart(3) + "%") + "  " +
        p.blurb
      );
    }
    return;
  }
  // Arg → shortcut for: status <id> backlog
  return cmdStatus(id, "backlog");
}
