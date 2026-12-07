import { readdirSync, readFileSync } from "node:fs";

import { writeThemed } from "./lib/theme.mjs";

const SOURCE_DIR = "assets/src";

const sources = readdirSync(SOURCE_DIR).filter((file) => file.endsWith(".svg"));
for (const file of sources) {
  writeThemed(file.replace(/\.svg$/, ""), readFileSync(`${SOURCE_DIR}/${file}`, "utf8"));
}
console.log("boards built", sources);
