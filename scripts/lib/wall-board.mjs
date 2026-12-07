import { board, escapeXml, STICKY_COLORS } from "./board.mjs";

const WIDTH = 258;
const HEIGHT = 132;
const GAP = 24;
const TOP = 96;
const TILTS = [-1.2, 1, -0.8, 1.4];
const LINE_LENGTH = 20;
const MAX_LINES = 2;
const STYLE = `
    .fold{fill:#000;opacity:.14}
    .tape{fill:var(--tape);opacity:.62;stroke:#151515;stroke-opacity:.1}
    .tag{font-size:11px;font-weight:600;letter-spacing:1px;fill:#151515;opacity:.5}
    .words{font-size:19px;font-weight:800;letter-spacing:-.3px;fill:#151515}
    .slot{fill:none;stroke:var(--dot);stroke-width:1.5;stroke-dasharray:4 6;stroke-linecap:round}
    .sway{transform-box:fill-box;transform-origin:50% 0;animation:sway 6s ease-in-out infinite}
    @keyframes sway{0%,100%{transform:rotate(-.6deg)}50%{transform:rotate(.6deg)}}
    @media (prefers-reduced-motion:reduce){.sway{animation:none}}`;
const DEFS = `
    <filter id="stick" x="-30%" y="-30%" width="160%" height="190%">
      <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#000" flood-opacity=".12"/>
      <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity=".16"/>
    </filter>`;

function wrap(text) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= LINE_LENGTH) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word.length > LINE_LENGTH ? `${word.slice(0, LINE_LENGTH - 1)}…` : word;
  }
  if (line) lines.push(line);
  if (lines.length <= MAX_LINES) return lines;
  const kept = lines.slice(0, MAX_LINES);
  kept[MAX_LINES - 1] = `${kept[MAX_LINES - 1].slice(0, LINE_LENGTH - 1)}…`;
  return kept;
}

const slotX = (index) => 48 + index * (WIDTH + GAP);

function renderNote(note, index) {
  const x = slotX(index);
  const right = x + WIDTH;
  const bottom = TOP + HEIGHT;
  const centerX = x + WIDTH / 2;
  const tilt = TILTS[index % TILTS.length];
  const lines = wrap(note.text)
    .map((line, i) => `<tspan x="${x + 20}" y="${TOP + 70 + i * 25}">${escapeXml(line)}</tspan>`)
    .join("");
  return `  <g transform="rotate(${tilt} ${centerX} ${TOP + HEIGHT / 2})">
    <g class="sway" style="animation-delay:${-index * 1.5}s">
      <g filter="url(#stick)">
        <path d="M${x} ${TOP}H${right}V${bottom - 20}L${right - 20} ${bottom}H${x}Z" fill="${STICKY_COLORS[index % STICKY_COLORS.length]}"/>
        <path d="M${right} ${bottom - 20}L${right - 20} ${bottom}V${bottom - 20}Z" class="fold"/>
      </g>
      <rect x="${centerX - 30}" y="${TOP - 10}" width="60" height="20" rx="2" class="tape" transform="rotate(${-tilt * 2} ${centerX} ${TOP})"/>
      <text x="${x + 20}" y="${TOP + 38}" class="mono tag">${escapeXml(note.tag)}</text>
      <text class="sans words">${lines}</text>
    </g>
  </g>`;
}

function renderEmptySlot(index, isNext) {
  const x = slotX(index);
  const hint = isNext
    ? `\n  <text x="${x + WIDTH / 2}" y="${TOP + HEIGHT / 2 + 4}" text-anchor="middle" class="mono mute" font-size="12">+ your note here</text>`
    : "";
  return `  <rect x="${x + 0.75}" y="${TOP + 0.75}" width="${WIDTH - 1.5}" height="${HEIGHT - 1.5}" rx="6" class="slot"/>${hint}`;
}

export function renderWallBoard({ notes, slots }) {
  const cells = Array.from({ length: slots }, (_, index) =>
    index < notes.length ? renderNote(notes[index], index) : renderEmptySlot(index, index === notes.length),
  );

  return board({
    height: TOP + HEIGHT + 48,
    title: "Sticky notes",
    desc: `${notes.map((note) => `${note.tag}: ${note.text}`).join(" ")} Click to leave yours.`,
    label: "06 / sticky notes",
    style: STYLE,
    defs: DEFS,
    right: `  <text x="1152" y="57" text-anchor="end" class="mono mute" font-size="13">${notes.length} pinned · click to leave yours</text>`,
    body: cells.join("\n"),
  });
}
