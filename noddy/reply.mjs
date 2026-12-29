/** Answers a puddle issue and closes it. Runs when an issue titled "puddle ..." is opened. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { call, contributions, recentIssues } from "./github.mjs";
import { DRY_AFTER, MOST, isPuddle, puddlesOn, squareName, visitorsNow } from "./puddles.mjs";
import { levelsEnding } from "./yard.mjs";

export function replyTo(issue, { calendar, issues, now }) {
  const all = [issue, ...issues.filter((i) => i.number !== issue.number)];
  if (!visitorsNow(all, now).some((i) => i.number === issue.number)) {
    const mine = visitorsNow(all, now).some((i) => i.user.login === issue.user.login);
    return mine
      ? `You already have a puddle in the yard. It dries up ${DRY_AFTER} days after you made it, then you can add another.`
      : `The yard already has ${MOST} puddles from visitors, which is as much as Noddy can take. Try again in a few days.`;
  }
  const date = new Date(now).toISOString().slice(0, 10), yards = {};
  const levelsFor = (d) => (yards[d] ??= levelsEnding(calendar, d).levels);
  const mine = puddlesOn({ date, day: 0, now, issues: all, levelsFor }).find((p) => p.by === issue.user.login);
  if (!mine) return "There is no dry grass left for a puddle right now. Try again in a few days.";
  return `Splash! There is a puddle at ${squareName(mine.square)} now. Noddy finds out on his next walk, usually within a day. It dries up in ${DRY_AFTER} days.`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { GITHUB_TOKEN: token, GITHUB_USER: user, GITHUB_REPOSITORY: repo, GITHUB_EVENT_PATH } = process.env;
  const { issue } = JSON.parse(readFileSync(GITHUB_EVENT_PATH, "utf8"));
  if (!isPuddle(issue.title)) process.exit(0); // a real issue, not a puddle
  const now = Date.now();
  const [calendar, issues] = await Promise.all([contributions(user, token, now), recentIssues(repo, token, now)]);
  const path = `/repos/${repo}/issues/${issue.number}`;
  await call(`${path}/comments`, token, { method: "POST", body: { body: replyTo(issue, { calendar, issues, now }) } });
  await call(path, token, { method: "PATCH", body: { state: "closed", state_reason: "completed" } });
}
