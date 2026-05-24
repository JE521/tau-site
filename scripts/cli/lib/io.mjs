/* ─────────────────────────────────────────────────────────────────────────────
 * scripts/cli/lib/io.mjs
 *
 * Terminal I/O helpers: ANSI colors, prompts via readline, spawn $EDITOR.
 *
 * No third-party deps — everything is built into Node.
 * ───────────────────────────────────────────────────────────────────────────── */

import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { writeFileSync, readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const ESC = "\x1b[";
export const COLORS = {
  reset:   ESC + "0m",
  bold:    ESC + "1m",
  dim:     ESC + "2m",
  pink:    ESC + "38;5;205m",
  purple:  ESC + "38;5;141m",
  cyan:    ESC + "38;5;87m",
  green:   ESC + "32m",
  yellow:  ESC + "33m",
  red:     ESC + "31m",
  muted:   ESC + "90m",
};

const useColor = process.stdout.isTTY;
function color(c, s) {
  if (!useColor) return s;
  return c + s + COLORS.reset;
}

export const c = {
  pink:   (s) => color(COLORS.pink,   s),
  purple: (s) => color(COLORS.purple, s),
  cyan:   (s) => color(COLORS.cyan,   s),
  green:  (s) => color(COLORS.green,  s),
  yellow: (s) => color(COLORS.yellow, s),
  red:    (s) => color(COLORS.red,    s),
  muted:  (s) => color(COLORS.muted,  s),
  bold:   (s) => color(COLORS.bold,   s),
};

/* ─── stdout helpers ─────────────────────────────────────────────────────── */

export function println(...args) {
  console.log(...args);
}
export function ok(msg)      { println(c.green("✓") + " " + msg); }
export function fail(msg)    { println(c.red("✕")   + " " + msg); }
export function info(msg)    { println(c.purple("›") + " " + msg); }
export function warn(msg)    { println(c.yellow("!") + " " + msg); }

/* ─── prompts ────────────────────────────────────────────────────────────── */

let rl = null;
function getRl() {
  if (!rl) rl = createInterface({ input: process.stdin, output: process.stdout });
  return rl;
}
export function closeRl() {
  if (rl) { rl.close(); rl = null; }
}

/** Ask a question, return user input (trimmed). */
export async function ask(label, opts = {}) {
  const { default: def, required = false } = opts;
  const hint = def ? c.muted(` [${def}]`) : "";
  const promptStr = `${c.purple("?")} ${label}${hint}${c.muted(" ›")} `;
  const raw  = await getRl().question(promptStr);
  const ans  = raw.trim();
  if (!ans) {
    if (def !== undefined) return def;
    if (required) {
      warn("this field is required.");
      return ask(label, opts);
    }
    return "";
  }
  return ans;
}

/** Ask a yes/no, default false. */
export async function confirm(label, def = false) {
  const yn = def ? "Y/n" : "y/N";
  const a  = (await ask(`${label} (${yn})`)).toLowerCase();
  if (!a) return def;
  return a.startsWith("y");
}

/** Multi-line input. End with a line containing only "." or empty line+EOF. */
export async function askMulti(label) {
  println(c.purple("?") + " " + label + c.muted(" (end with '.' on its own line)"));
  const lines = [];
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const line = await getRl().question("  ");
    if (line.trim() === ".") break;
    lines.push(line);
  }
  return lines.join("\n").trim();
}

/** Pick one from a list. Returns the chosen value. */
export async function pick(label, choices) {
  println(c.purple("?") + " " + label);
  choices.forEach((ch, i) => {
    println(`  ${c.cyan(String(i + 1).padStart(2, " "))}  ${ch}`);
  });
  const raw = await ask("pick", { default: "1" });
  const n   = Number.parseInt(raw, 10);
  if (Number.isInteger(n) && n >= 1 && n <= choices.length) return choices[n - 1];
  // accept the literal value too
  if (choices.includes(raw)) return raw;
  warn("invalid choice, try again.");
  return pick(label, choices);
}

/* ─── $EDITOR ─────────────────────────────────────────────────────────────── */

/**
 * Open the user's $EDITOR on the given initial content, return what they
 * saved (trimmed of nothing — preserves leading/trailing whitespace).
 *
 * Falls back to nano, vim, vi. If none are present, throws.
 */
export function editInEditor(initial, hint = "tau") {
  const editor = process.env.EDITOR || pickEditor();
  const tmp    = join(tmpdir(), `${hint}-${randomBytes(4).toString("hex")}.txt`);
  writeFileSync(tmp, initial ?? "");
  try {
    // Quote-safe split: support things like `code -w`
    const [cmd, ...args] = editor.split(/\s+/);
    const result = spawnSync(cmd, [...args, tmp], { stdio: "inherit" });
    if (result.status !== 0) throw new Error("editor exited with non-zero status");
    return readFileSync(tmp, "utf8");
  } finally {
    try { unlinkSync(tmp); } catch {}
  }
}

function pickEditor() {
  // Try common editors in order. Use `which` via spawnSync.
  for (const e of ["nano", "vim", "vi"]) {
    const r = spawnSync("which", [e], { stdio: "pipe" });
    if (r.status === 0 && r.stdout.toString().trim()) return e;
  }
  throw new Error("no editor found. set $EDITOR (e.g. export EDITOR=nano).");
}
