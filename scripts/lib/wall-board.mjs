import { board, escapeXml, STICKY_COLORS } from "./board.mjs";

const SLOTS = 8;
const COLUMNS = 4;
const WIDTH = 258;
const HEIGHT = 132;
const GAP = 24;
const TILTS = [-1.2, 1, -0.8, 1.4, 1.1, -1.3, 0.9, -1];
const LINE_LENGTH = 22;
const MAX_LINES = 3;
const STYLE = `
    .note{fill:#151515}
    .fold{fill:#000;opacity:.14}
    .tape{fill:var(--tape);opacity:.62;stroke:#151515;stroke-opacity:.1}
    .words{font-size:17px;font-weight:700;letter-spacing:-.2px;fill:#151515}
    .by{font-size:11px;fill:#151515;opacity:.5}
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

function slotOrigin(index) {
  return {
    x: 48 + (index % COLUMNS) * (WIDTH + GAP),
    y: 96 + Math.floor(index / COLUMNS) * (HEIGHT + GAP),
  };
}

function renderNote(note, index) {
  const { x, y } = slotOrigin(index);
  const right = x + WIDTH;
  const bottom = y + HEIGHT;
  const centerX = x + WIDTH / 2;
  const tilt = TILTS[index % TILTS.length];
  const lines = wrap(note.text)
    .map((line, i) => `<tspan x="${x + 20}" y="${y + 50 + i * 22}">${escapeXml(line)}</tspan>`)
    .join("");
  return `  <g transform="rotate(${tilt} ${centerX} ${y + HEIGHT / 2})">
    <g class="sway" style="animation-delay:${-index * 0.75}s">
      <g filter="url(#stick)">
        <path d="M${x} ${y}H${right}V${bottom - 20}L${right - 20} ${bottom}H${x}Z" fill="${STICKY_COLORS[index % STICKY_COLORS.length]}"/>
        <path d="M${right} ${bottom - 20}L${right - 20} ${bottom}V${bottom - 20}Z" class="fold"/>
      </g>
      <rect x="${centerX - 30}" y="${y - 10}" width="60" height="20" rx="2" class="tape" transform="rotate(${-tilt * 2} ${centerX} ${y})"/>
      <text class="sans words">${lines}</text>
      <text x="${x + 20}" y="${bottom - 14}" class="mono by">@${escapeXml(note.user)}</text>
    </g>
  </g>`;
}

function renderEmptySlot(index, isNext) {
  const { x, y } = slotOrigin(index);
  const hint = isNext
    ? `\n  <text x="${x + WIDTH / 2}" y="${y + HEIGHT / 2 + 4}" text-anchor="middle" class="mono mute" font-size="12">+ your note here</text>`
    : "";
  return `  <rect x="${x + 0.75}" y="${y + 0.75}" width="${WIDTH - 1.5}" height="${HEIGHT - 1.5}" rx="6" class="slot"/>${hint}`;
}

export function renderWallBoard({ notes }) {
  const pinned = notes.slice(0, SLOTS);
  const rows = pinned.length >= COLUMNS ? SLOTS / COLUMNS : 1;
  const slots = Array.from({ length: rows * COLUMNS }, (_, index) =>
    index < pinned.length ? renderNote(pinned[index], index) : renderEmptySlot(index, index === pinned.length),
  );
  const count = `${pinned.length} ${pinned.length === 1 ? "note" : "notes"} pinned · click to leave yours`;

  return board({
    height: 96 + rows * HEIGHT + (rows - 1) * GAP + 48,
    title: "The wall",
    desc: `Notes left by visitors. ${pinned.map((note) => `${note.user}: ${note.text}`).join(". ")}`,
    label: "06 / the wall",
    style: STYLE,
    defs: DEFS,
    right: `  <text x="1152" y="57" text-anchor="end" class="mono mute" font-size="13">${count}</text>`,
    body: slots.join("\n"),
  });
}
