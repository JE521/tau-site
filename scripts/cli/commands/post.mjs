/* tau post — blog posts on the home feed. */

import { readJson, writeJson, slugify, uniqueSlug } from "../lib/data.mjs";
import { ask, askMulti, confirm, editInEditor, c, println, ok, fail, info } from "../lib/io.mjs";
import { display, iso } from "../lib/dates.mjs";

const FILE = "src/data/posts.json";

export async function run([sub, ...rest]) {
  switch (sub) {
    case "add":    return cmdAdd();
    case "list":   return cmdList();
    case "edit":   return cmdEdit(rest[0]);
    case "delete":
    case "rm":     return cmdDelete(rest[0]);
    default:       printHelp(); break;
  }
}

function printHelp() {
  println(`
${c.bold("tau post")} — blog posts

  ${c.cyan("add")}                 interactive: create a new post
  ${c.cyan("list")}                list every post with id + date
  ${c.cyan("edit")} ${c.muted("<id>")}            open a post body in $EDITOR
  ${c.cyan("delete")} ${c.muted("<id>")}          remove a post (confirm prompted)
`);
}

function load() { return readJson(FILE); }
function save(posts) { writeJson(FILE, posts); }

async function cmdAdd() {
  const posts = load();
  const ids   = new Set(posts.map((p) => p.id));

  const title = await ask("title", { required: true });
  const id    = uniqueSlug(slugify(title), ids);

  println(c.muted(`  id = ${id}`));

  const tagsRaw = await ask("tags (comma-separated)");
  const mood    = await ask("mood (optional)");
  const editIt  = await confirm("write the body in $EDITOR?", true);

  let body;
  if (editIt) {
    body = editInEditor(
      "",
      `post-${id}`
    ).trim();
  } else {
    body = await askMulti("body");
  }

  if (!body) {
    fail("empty body, aborting.");
    return;
  }

  const now = new Date();
  const post = {
    id,
    date: display(now),
    iso:  iso(now),
    title,
    body,
    tags: tagsRaw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
  };
  if (mood) post.mood = mood;

  posts.unshift(post);
  save(posts);

  ok(`added post ${c.purple(id)} — ${title}`);
  info("run `pnpm tau publish` to rebuild and deploy.");
}

function cmdList() {
  const posts = load();
  if (posts.length === 0) { println(c.muted("(no posts yet)")); return; }
  for (const p of posts) {
    println(
      c.cyan(p.iso.slice(0, 10)) + "  " +
      c.purple(p.id.padEnd(28)) + "  " +
      p.title
    );
  }
}

async function cmdEdit(id) {
  if (!id) { fail("usage: tau post edit <id>"); return; }
  const posts = load();
  const i = posts.findIndex((p) => p.id === id);
  if (i < 0) { fail(`no such post: ${id}`); return; }
  const p = posts[i];

  println(c.muted(`editing post: ${p.title}`));

  // Open the body in $EDITOR
  const newBody = editInEditor(p.body, `post-${p.id}`).trim();
  if (newBody && newBody !== p.body) p.body = newBody;

  const newTitle = await ask("title", { default: p.title });
  const newTags  = await ask("tags (comma-separated)", { default: p.tags.join(", ") });
  const newMood  = await ask("mood (blank to clear)", { default: p.mood || "" });

  p.title = newTitle;
  p.tags  = newTags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (newMood) p.mood = newMood; else delete p.mood;

  // Bump the date stamp so the edit floats it back up the feed?
  // Don't — that hides "this is an edit" vs "this is new". Leave dates alone.

  posts[i] = p;
  save(posts);
  ok(`updated ${c.purple(id)}`);
}

async function cmdDelete(id) {
  if (!id) { fail("usage: tau post delete <id>"); return; }
  const posts = load();
  const i = posts.findIndex((p) => p.id === id);
  if (i < 0) { fail(`no such post: ${id}`); return; }
  const p = posts[i];
  println(c.muted(`  ${p.date}`));
  println(c.bold(`  ${p.title}`));
  println("");
  const yes = await confirm(`delete this post?`, false);
  if (!yes) { info("aborted."); return; }
  posts.splice(i, 1);
  save(posts);
  ok(`deleted ${c.purple(id)}`);
}
