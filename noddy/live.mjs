/**
 * Runs once a day in the workflow: node live.mjs MEMORY_FILE OUT_DIR
 * Reads yesterday's memory, lives one day, and writes noddy.json, noddy.svg and noddy-dark.svg.
 * Running it twice on one day only redraws, so he never ages two days in one.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contributions, recentIssues } from "./github.mjs";
import { puddlesOn } from "./puddles.mjs";
import { render } from "./render.mjs";
import { liveOneDay, luck, newborn } from "./train.mjs";
import { KENNEL, Yard, levelsEnding, walk } from "./yard.mjs";

/** One day, given everything from the outside world. Returns the new memory and both drawings. */
export function today(memory, { calendar, issues, now }) {
  const date = new Date(now).toISOString().slice(0, 10);
  if (memory.today?.date !== date) {
    const yards = {};
    const levelsFor = (d) => (yards[d] ??= levelsEnding(calendar, d).levels);
    const puddles = puddlesOn({ date, day: memory.day + 1, now, issues, levelsFor });
    const { state, path } = liveOneDay(memory, date, levelsFor, { puddles: puddles.map((p) => p.square) });
    memory = { ...state, today: { date, puddles, levels: [...levelsFor(date)], moves: path.map((s) => s.action).join("") } };
  }
  const { levels: list, puddles, moves } = memory.today;
  const levels = Uint8Array.from(list), wet = puddles.map((p) => p.square), result = memory.history.at(-1);
  const yard = new Yard(levels, wet);
  yard.reset(...KENNEL);
  let i = 0;
  const path = result.total === 0 ? [] : walk(yard, () => +moves[i++]);
  const { start } = levelsEnding([], date);
  const day = { result, path, levels, start, puddles, history: memory.history, randomDog: result.total === 0 ? null : luck(levels, wet) };
  return { memory, light: render(day, "light"), dark: render(day, "dark") };
}

export function wakeUp(file, birth, now) {
  if (birth) return newborn(Math.floor(now / 864e5));
  // Never start over by accident: a missing file is an error, not a new puppy.
  if (!existsSync(file)) throw new Error(`${file} is missing. To start Noddy from day 1, run the workflow by hand with "birth" ticked.`);
  return JSON.parse(readFileSync(file, "utf8"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , file, out] = process.argv;
  const { GITHUB_TOKEN: token, GITHUB_USER: user, GITHUB_REPOSITORY: repo, NODDY_BIRTH } = process.env;
  if (!file || !out || !token || !user || !repo) throw new Error("usage: GITHUB_TOKEN, GITHUB_USER and GITHUB_REPOSITORY set, then node live.mjs MEMORY_FILE OUT_DIR");
  const now = Date.now();
  const before = wakeUp(file, NODDY_BIRTH === "true", now);
  const [calendar, issues] = await Promise.all([contributions(user, token, now), recentIssues(repo, token, now)]);
  const { memory, light, dark } = today(before, { calendar, issues, now });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "noddy.json"), JSON.stringify(memory));
  writeFileSync(join(out, "noddy.svg"), light);
  writeFileSync(join(out, "noddy-dark.svg"), dark);
  const r = memory.history.at(-1);
  console.log(`day ${r.day}: found ${r.found} of ${r.total}, average ${r.average}, puddles ${r.puddles}`);
}
