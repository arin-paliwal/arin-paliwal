import { board, escapeXml, fmt } from "./board.mjs";

const TILE_COLUMNS = [48, 224, 400, 624, 888];
const LANG_COLORS = ["#6f63ff", "#c8f04a", "#ff9fd0", "#ffd84d", "#7cc8ff"];
const STYLE = `
    .bar{fill:var(--ink)}
    .peak{fill:#c8f04a;stroke:var(--ink);stroke-width:1.5}
    .track{fill:var(--line)}
    .axis{stroke:var(--line);stroke-width:1.5;stroke-dasharray:1 7;stroke-linecap:round}
    .live{fill:#3ecf6e;animation:live 1.8s ease-in-out infinite}
    .grow{transform-box:fill-box;transform-origin:50% 100%;animation:grow .9s cubic-bezier(.2,.8,.2,1) both}
    .slide{transform-box:fill-box;transform-origin:0 50%;animation:slide 1s cubic-bezier(.2,.8,.2,1) both}
    @keyframes live{0%,100%{opacity:1}50%{opacity:.25}}
    @keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
    @keyframes slide{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    @media (prefers-reduced-motion:reduce){.live,.grow,.slide{animation:none}}`;

export function renderStatsBoard({ stats, labels, values, languages, synced }) {
  const tiles = stats
    .map(([value, label], i) => {
      const x = TILE_COLUMNS[i];
      return [
        `  <text x="${x}" y="130" class="sans ink" font-size="40" font-weight="800" letter-spacing="-1.4">${escapeXml(value)}</text>`,
        `  <text x="${x}" y="156" class="mono mute" font-size="12">${escapeXml(label)}</text>`,
      ].join("\n");
    })
    .join("\n");

  const peak = Math.max(...values, 1);
  const peakIndex = values.indexOf(Math.max(...values));
  const bars = values
    .map((value, i) => {
      const x = 48 + i * 45;
      const height = Math.max(4, Math.round((value / peak) * 120));
      const y = 388 - height;
      const isPeak = i === peakIndex;
      const valueClass = isPeak ? `class="mono ink" font-size="11" font-weight="700"` : `class="mono mute" font-size="11"`;
      return [
        `  <rect x="${x}" y="${y}" width="32" height="${height}" rx="${Math.min(6, height / 2)}" class="${isPeak ? "peak" : "bar"} grow" style="animation-delay:${i * 40}ms"/>`,
        `  <text x="${x + 16}" y="${y - 8}" text-anchor="middle" ${valueClass}>${value}</text>`,
        `  <text x="${x + 16}" y="410" text-anchor="middle" class="mono mute" font-size="11">${escapeXml(labels[i])}</text>`,
      ].join("\n");
    })
    .join("\n");

  const rows = languages ?? [];
  const maxPercent = Math.max(...rows.map((l) => l.percent), 1);
  const rowStep = rows.length > 4 ? 34 : 42;
  const langRows = rows
    .map((lang, i) => {
      const y = 252 + i * rowStep;
      const width = Math.max(6, Math.round((lang.percent / maxPercent) * 528));
      return [
        `  <text x="624" y="${y}" class="sans ink" font-size="15" font-weight="600">${escapeXml(lang.name)}</text>`,
        `  <text x="1152" y="${y}" text-anchor="end" class="mono mute" font-size="12">${lang.percent.toFixed(1)}% · ${fmt(lang.hours)} hrs</text>`,
        `  <rect x="624" y="${y + 9}" width="528" height="6" rx="3" class="track"/>`,
        `  <rect x="624" y="${y + 9}" width="${width}" height="6" rx="3" fill="${LANG_COLORS[i % LANG_COLORS.length]}" class="slide" style="animation-delay:${i * 80}ms"/>`,
      ].join("\n");
    })
    .join("\n");

  const syncLabel = `synced ${synced}`;
  const liveX = Math.round(1152 - syncLabel.length * 7.25 - 13);

  return board({
    height: 460,
    title: "By the numbers",
    desc: `${stats.map(([value, label]) => `${value} ${label}`).join(", ")}.`,
    label: "03 / by the numbers",
    style: STYLE,
    right: [
      `  <circle cx="${liveX}" cy="53" r="4" class="live"/>`,
      `  <text x="1152" y="57" text-anchor="end" class="mono mute" font-size="12">${escapeXml(syncLabel)}</text>`,
    ].join("\n"),
    body: [
      tiles,
      `  <text x="48" y="214" class="mono mute" font-size="12">contributions per month</text>`,
      `  <line x1="48" y1="388.5" x2="575" y2="388.5" class="axis"/>`,
      bars,
      `  <text x="624" y="214" class="mono mute" font-size="12">where the hours go</text>`,
      langRows,
    ].join("\n"),
  });
}
