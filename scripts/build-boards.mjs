import { readdirSync, readFileSync } from "node:fs";

import { WALL_NOTES } from "./constants/wall-notes.mjs";
import { writeThemed } from "./lib/theme.mjs";
import { renderWallBoard } from "./lib/wall-board.mjs";

const SOURCE_DIR = "assets/src";

const sources = readdirSync(SOURCE_DIR).filter((file) => file.endsWith(".svg"));
for (const file of sources) {
  writeThemed(file.replace(/\.svg$/, ""), readFileSync(`${SOURCE_DIR}/${file}`, "utf8"));
}
writeThemed("notes", renderWallBoard({ notes: WALL_NOTES }));
console.log("boards built", [...sources, "notes"]);
