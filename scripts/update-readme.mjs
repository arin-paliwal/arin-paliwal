import { readFileSync, writeFileSync } from "node:fs";

import { fmt } from "./lib/board.mjs";
import { renderHeatmapBoard } from "./lib/heatmap-board.mjs";
import { renderStatsBoard } from "./lib/stats-board.mjs";
import { writeThemed } from "./lib/theme.mjs";

const LOGIN = "arin-paliwal";
const JOINED = new Date("2022-02-22");
const README = "README.md";
const IGNORED_LANGS = new Set(["Other", "YAML", "JSON", "TOML", "Markdown", "Text", "Ezhil", "Bash", "INI"]);

let readme = readFileSync(README, "utf8");
const ghHeaders = { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" };

function setBlock(name, content) {
  const re = new RegExp(`(<!--${name}:START-->)[\\s\\S]*?(<!--${name}:END-->)`);
  if (!re.test(readme)) throw new Error(`missing block ${name}`);
  readme = readme.replace(re, `$1\n${content}\n$2`);
}

function setMeta(key, value) {
  readme = readme.replace(new RegExp(`<!--META:${key}=[^>]*-->`), `<!--META:${key}=${value}-->`);
}

function getMeta(key) {
  return readme.match(new RegExp(`<!--META:${key}=([^>]*)-->`))?.[1] ?? null;
}

const gql = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: ghHeaders,
  body: JSON.stringify({
    query: `{ user(login: "${LOGIN}") {
      contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } } }
      pullRequests { totalCount }
    } }`,
  }),
}).then((r) => r.json());

const calendar = gql.data.user.contributionsCollection.contributionCalendar;
const contrib = calendar.totalContributions;
const prs = gql.data.user.pullRequests.totalCount;
const user = await fetch(`https://api.github.com/users/${LOGIN}`, { headers: ghHeaders }).then((r) => r.json());
const years = Math.floor((Date.now() - JOINED.getTime()) / (365.25 * 24 * 3600 * 1000));

let hours = getMeta("hours");
let languages = null;
if (process.env.WAKATIME_API_KEY) {
  try {
    const auth = { Authorization: `Basic ${Buffer.from(process.env.WAKATIME_API_KEY).toString("base64")}` };
    const total = await fetch("https://wakatime.com/api/v1/users/current/all_time_since_today", { headers: auth }).then((r) => r.json());
    hours = fmt(Math.floor(total.data.total_seconds / 3600));
    const allTime = await fetch("https://wakatime.com/api/v1/users/current/stats/all_time", { headers: auth }).then((r) => r.json());
    languages = allTime.data.languages
      .filter((l) => !IGNORED_LANGS.has(l.name))
      .slice(0, 5)
      .map((l) => ({ name: l.name, percent: l.percent, hours: Math.round(l.total_seconds / 3600) }));
    setMeta("hours", hours);
    setMeta("langs", languages.map((l) => `${l.name}:${l.percent}:${l.hours}`).join(","));
  } catch (err) {
    console.warn("wakatime unavailable, keeping previous values:", err.message);
    languages = null;
  }
}
if (!languages) {
  languages = (getMeta("langs") ?? "").split(",").filter(Boolean).map((entry) => {
    const [name, percent, hrs] = entry.split(":");
    return { name, percent: parseFloat(percent), hours: parseInt(hrs, 10) };
  });
  if (languages.length === 0) languages = null;
}

const byMonth = new Map();
for (const w of calendar.weeks) {
  for (const d of w.contributionDays) {
    const key = d.date.slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + d.contributionCount);
  }
}
const months = [...byMonth.keys()].sort().slice(-12);
const labels = months.map((m) => new Date(`${m}-15`).toLocaleString("en-US", { month: "short" }));
const values = months.map((m) => byMonth.get(m));

const now = new Date().toISOString().slice(0, 16).replace("T", " ");
const synced = `${now} UTC`;

const stats = [
  [fmt(contrib), "contributions · 12 mo"],
  [`${hours}+`, "hours coded"],
  [fmt(prs), "pull requests"],
  [String(user.public_repos), "public repos"],
  [`${years}+`, "years shipping"],
];
writeThemed("stats", renderStatsBoard({ stats, labels, values, languages, synced }));
writeThemed("heatmap", renderHeatmapBoard({ calendar }));

const events = await fetch(`https://api.github.com/users/${LOGIN}/events/public?per_page=100`, { headers: ghHeaders }).then((r) => r.json());
const ago = (iso) => {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
};
const items = [];
for (const e of Array.isArray(events) ? events : []) {
  if (items.length >= 6) break;
  const repo = (e.repo?.name ?? "").replace(`${LOGIN}/`, "");
  const link = `[\`${repo}\`](https://github.com/${e.repo?.name})`;
  let text = null;
  if (e.type === "PushEvent") {
    const n = e.payload.commits?.length ?? e.payload.size ?? 0;
    text = n > 0 ? `pushed ${n} commit${n === 1 ? "" : "s"} to ${link}` : `pushed to ${link}`;
  } else if (e.type === "PullRequestEvent" && ["opened", "closed"].includes(e.payload.action)) {
    const verb = e.payload.action === "opened" ? "opened" : e.payload.pull_request?.merged ? "merged" : "closed";
    text = `${verb} a pull request in ${link}`;
  } else if (e.type === "CreateEvent" && e.payload.ref_type === "repository") {
    text = `created a new repo ${link}`;
  } else if (e.type === "WatchEvent") {
    text = `starred ${link}`;
  } else if (e.type === "ReleaseEvent" && e.payload.action === "published") {
    text = `published a release in ${link}`;
  } else if (e.type === "IssuesEvent" && e.payload.action === "opened") {
    text = `opened an issue in ${link}`;
  }
  if (!text || (items.length && items[items.length - 1].text === text)) continue;
  items.push({ when: ago(e.created_at), text });
}
if (items.length === 0) items.push({ when: "quiet", text: "nothing shipped publicly in the last few days" });

const activityBlock =
  "| when | what |\n| :-- | :-- |\n" +
  items.map((i) => `| \`${i.when}\` | ${i.text} |`).join("\n");
setBlock("ACTIVITY", activityBlock);

setMeta("synced", synced);
setBlock("SYNC", `<sub><samp>live data, refreshed every 6 hours &nbsp;·&nbsp; last sync ${synced}</samp></sub>`);

writeFileSync(README, readme);
console.log("readme updated", { contrib, prs, hours, months: months.length, activity: items.length, languages: languages?.length ?? "kept" });
