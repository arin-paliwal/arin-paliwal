import { writeFileSync } from "node:fs";

const DARK_RULE = /@media \(prefers-color-scheme:dark\)\{(svg\{[^}]*\})\}/;

export const toLight = (svg) => svg.replace(DARK_RULE, "");
export const toDark = (svg) => svg.replace(DARK_RULE, "$1");

export function writeThemed(name, svg) {
  if (!DARK_RULE.test(svg)) throw new Error(`board ${name} has no dark theme rule`);
  writeFileSync(`assets/${name}-light.svg`, toLight(svg));
  writeFileSync(`assets/${name}-dark.svg`, toDark(svg));
}
