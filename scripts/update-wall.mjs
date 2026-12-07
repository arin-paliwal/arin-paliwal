import { PRESET_NOTES, WALL_SLOTS } from "./constants/wall-notes.mjs";
import { writeThemed } from "./lib/theme.mjs";
import { renderWallBoard } from "./lib/wall-board.mjs";

const REPO = "arin-paliwal/arin-paliwal";
const API = `https://api.github.com/repos/${REPO}`;
const NOTE_PREFIX = /^sticky:\s*(.+)/i;
const HIDDEN_LABEL = "hidden";
const MAX_LENGTH = 40;

const headers = {
  Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  Accept: "application/vnd.github+json",
  "Content-Type": "application/json",
};

const clean = (text) =>
  text
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_LENGTH);

const issues = await fetch(`${API}/issues?state=all&per_page=100&sort=created&direction=asc`, { headers }).then((r) => r.json());
if (!Array.isArray(issues)) throw new Error(`could not list issues: ${JSON.stringify(issues).slice(0, 200)}`);

const visitorNotes = issues
  .filter((issue) => !issue.pull_request && NOTE_PREFIX.test(issue.title))
  .filter((issue) => !issue.labels.some((label) => label.name === HIDDEN_LABEL))
  .map((issue) => ({ number: issue.number, tag: `@${issue.user.login}`, text: clean(issue.title.match(NOTE_PREFIX)[1]) }))
  .filter((note) => note.text.length > 0);

const notes = [...PRESET_NOTES, ...visitorNotes].slice(-WALL_SLOTS);
writeThemed("notes", renderWallBoard({ notes, slots: WALL_SLOTS }));

const issueNumber = Number(process.env.ISSUE_NUMBER);
if (issueNumber && visitorNotes.some((note) => note.number === issueNumber)) {
  await fetch(`${API}/issues/${issueNumber}/comments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ body: "Pinned to the board. Thanks for stopping by. It can take a few minutes to show up on the profile." }),
  });
  await fetch(`${API}/issues/${issueNumber}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ state: "closed", state_reason: "completed" }),
  });
}

console.log("wall updated", { visitors: visitorNotes.length, shown: notes.length });
