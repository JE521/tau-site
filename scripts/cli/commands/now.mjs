/* tau now — edit the /now page sections.
 *
 * Simplest UX: dump the JSON to $EDITOR. tau already knows JSON-ish syntax,
 * and the structure is just headings + lines. We validate it parses after
 * save and bail without writing if it's invalid.
 */

import { readJson, writeJson } from "../lib/data.mjs";
import { editInEditor, c, println, ok, fail } from "../lib/io.mjs";

const FILE = "src/data/now.json";

export async function run([sub]) {
  switch (sub) {
    case "edit":
    case undefined:
      return cmdEdit();
    default:
      printHelp();
  }
}

function printHelp() {
  println(`
${c.bold("tau now")} — edit the /now page

  ${c.cyan("edit")}    open src/data/now.json in $EDITOR
            (this is the default — you can just run \`pnpm tau now\`)

each section is { "heading": "...", "lines": ["...", "..."] }.
add a section by appending to the array; add a line by appending to its
"lines" array.
`);
}

async function cmdEdit() {
  const current = readJson(FILE);
  const initial = JSON.stringify(current, null, 2) + "\n";
  const edited  = editInEditor(initial, "now");

  let parsed;
  try {
    parsed = JSON.parse(edited);
  } catch (e) {
    fail(`couldn't parse the edited file as JSON: ${e.message}`);
    fail("no changes saved.");
    return;
  }
  if (!Array.isArray(parsed)) {
    fail("expected the top-level value to be an array of sections.");
    return;
  }
  for (const s of parsed) {
    if (typeof s?.heading !== "string" || !Array.isArray(s?.lines)) {
      fail("each section needs { heading: string, lines: string[] }.");
      return;
    }
  }
  writeJson(FILE, parsed);
  ok("saved.");
}
