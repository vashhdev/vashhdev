/**
 * Puddles come from two places: visitors, who open an issue whose title
 * is "puddle" or "puddle T3", and rain, so the yard keeps changing when nobody visits.
 * Nothing is stored. Today's puddles are worked out from recent issues and the date.
 */
import { rng } from "./brain.mjs";
import { DAYS, KENNEL, MOVES, WEEKS } from "./yard.mjs";

export const DRY_AFTER = 7; // days
export const MOST = 8; // puddles at once
const RAIN_FROM = 21; // he gets three dry weeks to learn the basics
const RAIN_CHANCE = 0.08; // per day

const at = (x, y) => y * WEEKS + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < WEEKS && y < DAYS;
const addDays = (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10);

export const squareName = ([x, y]) => String.fromCharCode(65 + x) + (y + 1);

const TITLE = /^\s*puddle\s*[:#-]?\s*(?:([a-z])\s*(\d+))?\s*[.!]*\s*$/i;

/** Only titles that are nothing but a puddle request count, so real issues are left alone. */
export const isPuddle = (title) => TITLE.test(title ?? "");

/** "puddle T3" gives [19, 2]. "puddle" alone, or a square that does not exist, gives null. */
export function wishFrom(title) {
  const [, column, row] = TITLE.exec(title ?? "") ?? [];
  return column && +row >= 1 && +row <= DAYS ? [column.toUpperCase().charCodeAt(0) - 65, +row - 1] : null;
}

/** True if Noddy could still walk to every dry square. Stops anyone fencing him in. */
function connected(wet) {
  const seen = new Uint8Array(WEEKS * DAYS), queue = [KENNEL];
  seen[at(...KENNEL)] = 1;
  for (const [x, y] of queue) for (const [mx, my] of MOVES) {
    const nx = x + mx, ny = y + my;
    if (!inside(nx, ny) || seen[at(nx, ny)] || wet.has(at(nx, ny))) continue;
    seen[at(nx, ny)] = 1;
    queue.push([nx, ny]);
  }
  return queue.length === WEEKS * DAYS - wet.size;
}

/** Puddles only sit on empty grass, never on a contribution or at the kennel door. */
function allowed(x, y, levels, wet) {
  if (!inside(x, y) || levels[at(x, y)] !== 0 || wet.has(at(x, y))) return false;
  if (Math.abs(x - KENNEL[0]) + Math.abs(y - KENNEL[1]) <= 1) return false;
  return connected(new Set([...wet, at(x, y)]));
}

/** The allowed square closest to the one asked for. */
function settle([wx, wy], levels, wet) {
  let best = null, bestD = Infinity;
  for (let y = 0; y < DAYS; y++) for (let x = 0; x < WEEKS; x++) {
    const d = (x - wx) ** 2 + (y - wy) ** 2;
    if (d < bestD && allowed(x, y, levels, wet)) { best = [x, y]; bestD = d; }
  }
  return best;
}

/** Recent puddle issues that count: people only, one each, oldest first. */
export function visitorsNow(issues, now) {
  const seen = new Set();
  return issues
    .filter((i) => !i.pull_request && i.user?.type !== "Bot" && isPuddle(i.title))
    .filter((i) => { const age = now - Date.parse(i.created_at); return age > -6e4 && age < DRY_AFTER * 864e5; })
    .sort((a, b) => a.number - b.number)
    .filter((i) => !seen.has(i.user.login) && seen.add(i.user.login))
    .slice(0, MOST);
}

/** A shower leaves one pond of three to five squares beside a treat, or null if it stayed dry. */
function shower(date, levelsFor) {
  const random = rng([...date].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261));
  if (random() >= RAIN_CHANCE) return null;
  const levels = levelsFor(date), treats = [];
  levels.forEach((v, i) => { if (v > 0 && v < 255) treats.push([i % WEEKS, (i / WEEKS) | 0]); });
  if (!treats.length) return null;
  let spot = treats[(random() * treats.length) | 0];
  const pond = [], size = 3 + ((random() * 3) | 0);
  for (let i = 0; i < 40 && pond.length < size; i++) {
    const [mx, my] = MOVES[(random() * MOVES.length) | 0], next = [spot[0] + mx, spot[1] + my];
    if (!inside(...next)) continue;
    spot = next;
    if (levels[at(...spot)] === 0 && !pond.some((p) => p[0] === spot[0] && p[1] === spot[1])) pond.push(spot);
  }
  return pond;
}

/** Everything wet today: [{ square: [x, y], by: login or null for rain }]. */
export function puddlesOn({ date, day, now, issues, levelsFor }) {
  const levels = levelsFor(date), wet = new Set(), out = [];
  const add = (square, by) => {
    if (!square || out.length >= MOST || !allowed(...square, levels, wet)) return;
    wet.add(at(...square));
    out.push({ square, by });
  };
  for (const issue of visitorsNow(issues, now)) {
    const random = rng(issue.number * 104729);
    const wish = wishFrom(issue.title) ?? [(random() * WEEKS) | 0, (random() * DAYS) | 0];
    add(settle(wish, levels, wet), issue.user.login);
  }
  for (let ago = 0; ago < DRY_AFTER; ago++) {
    if (day - ago < RAIN_FROM) break;
    for (const square of shower(addDays(date, -ago), levelsFor) ?? []) add(square, null);
  }
  return out;
}
