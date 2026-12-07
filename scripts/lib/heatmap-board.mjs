import { board, fmt } from "./board.mjs";

const QUARTILES = [0.25, 0.5, 0.75];
const CELL = 16;
const GRID_TOP = 96;
const WEEKS = 53;
const STEP = (1104 - CELL) / (WEEKS - 1);
const STYLE = `
    .l0{fill:var(--line)}
    .l1{fill:var(--h1)}
    .l2{fill:var(--h2)}
    .l3{fill:var(--h3)}
    .l4{fill:var(--h4)}
    .best{fill:var(--h4);stroke:var(--ink);stroke-width:1.5}
    .wk{animation:pop .5s ease-out both}
    @keyframes pop{from{opacity:0}to{opacity:1}}
    @media (prefers-reduced-motion:reduce){.wk{animation:none}}`;

const round = (n) => Math.round(n * 100) / 100;
const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function renderHeatmapBoard({ calendar }) {
  const weeks = calendar.weeks.slice(-WEEKS);
  const days = weeks.flatMap((week) => week.contributionDays);
  const best = days.reduce((top, day) => (day.contributionCount > top.contributionCount ? day : top), days[0]);
  const activeDays = days.filter((day) => day.contributionCount > 0).length;

  const activeCounts = days.map((day) => day.contributionCount).filter((count) => count > 0).sort((a, b) => a - b);
  const thresholds = QUARTILES.map((q) => activeCounts[Math.floor(q * (activeCounts.length - 1))] ?? 0);
  const levelOf = (count) => (count === 0 ? 0 : 1 + thresholds.filter((threshold) => count > threshold).length);

  let longestStreak = 0;
  let streak = 0;
  for (const day of days) {
    streak = day.contributionCount > 0 ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
  }

  const columns = weeks
    .map((week, wi) => {
      const x = round(48 + wi * STEP);
      const cells = week.contributionDays
        .map((day) => {
          const y = round(GRID_TOP + day.weekday * STEP);
          const isBest = best.contributionCount > 0 && day.date === best.date;
          const level = isBest ? "best" : `l${levelOf(day.contributionCount)}`;
          return `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="4" class="${level}"/>`;
        })
        .join("");
      return `  <g class="wk" style="animation-delay:${wi * 12}ms">${cells}</g>`;
    })
    .join("\n");

  const monthLabels = [];
  let lastLabelWeek = -4;
  weeks.forEach((week, wi) => {
    const month = week.contributionDays[0].date.slice(0, 7);
    const previous = wi > 0 ? weeks[wi - 1].contributionDays[0].date.slice(0, 7) : null;
    if (month === previous || wi - lastLabelWeek < 3 || wi > WEEKS - 2) return;
    lastLabelWeek = wi;
    const name = new Date(`${month}-15T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    monthLabels.push(`  <text x="${round(48 + wi * STEP)}" y="264" class="mono mute" font-size="11">${name}</text>`);
  });

  const legend = [0, 1, 2, 3, 4]
    .map((level, i) => `<rect x="${1012 + i * 20}" y="291" width="${CELL}" height="${CELL}" rx="4" class="l${level}"/>`)
    .join("");

  const summary = `${fmt(activeDays)} active days · longest streak ${fmt(longestStreak)} days · best day ${fmt(best.contributionCount)} on ${shortDate(best.date)}`;

  return board({
    height: 355,
    title: "A year on the board",
    desc: `${fmt(calendar.totalContributions)} contributions in the last year. ${summary}.`,
    label: "04 / a year on the board",
    style: STYLE,
    right: `  <text x="1152" y="57" text-anchor="end" class="mono mute" font-size="13">${fmt(calendar.totalContributions)} contributions · last 12 months</text>`,
    body: [
      columns,
      monthLabels.join("\n"),
      `  <text x="48" y="303" class="mono mute" font-size="12">${summary}</text>`,
      `  <text x="1002" y="303" text-anchor="end" class="mono mute" font-size="11">less</text>`,
      `  ${legend}`,
      `  <text x="1152" y="303" text-anchor="end" class="mono mute" font-size="11">more</text>`,
    ].join("\n"),
  });
}
