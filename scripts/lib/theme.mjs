import { writeFileSync } from "node:fs";

import { BOARD_GAP_PX, CONTENT_WIDTH_PX, HALF_WIDTH_BOARDS } from "../constants/layout.mjs";

const OUTPUT_DIR = "assets/canvas";
const DARK_RULE = /@media \(prefers-color-scheme:dark\)\{(svg\{[^}]*\})\}/;
const ROOT_SIZE = /^<svg([^>]*?) viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)" width="([\d.]+)" height="([\d.]+)"/;

const round = (n) => Math.round(n * 100) / 100;

export const toLight = (svg) => svg.replace(DARK_RULE, "");
export const toDark = (svg) => svg.replace(DARK_RULE, "$1");

function withBottomGap(name, svg) {
  const match = svg.match(ROOT_SIZE);
  if (!match) throw new Error(`board ${name} has no root viewBox`);
  const [, attrs, minX, minY, width, height] = match;
  const displayWidth = HALF_WIDTH_BOARDS.includes(name) ? CONTENT_WIDTH_PX / 2 : CONTENT_WIDTH_PX;
  const padded = round(Number(height) + (BOARD_GAP_PX * Number(width)) / displayWidth);
  return svg.replace(ROOT_SIZE, `<svg${attrs} viewBox="${minX} ${minY} ${width} ${padded}" width="${width}" height="${padded}"`);
}

export function writeThemed(name, svg) {
  if (!DARK_RULE.test(svg)) throw new Error(`board ${name} has no dark theme rule`);
  const spaced = withBottomGap(name, svg);
  writeFileSync(`${OUTPUT_DIR}/${name}-light.svg`, toLight(spaced));
  writeFileSync(`${OUTPUT_DIR}/${name}-dark.svg`, toDark(spaced));
}
