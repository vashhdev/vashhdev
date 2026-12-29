/** node --test noddy/test.mjs */
import assert from "node:assert/strict";
import { test } from "node:test";
import { today, wakeUp } from "./live.mjs";
import { MOST, isPuddle, puddlesOn, squareName, visitorsNow, wishFrom } from "./puddles.mjs";
import { replyTo } from "./reply.mjs";
import { newborn } from "./train.mjs";
import { campfireCard, recordCard } from "./cards.mjs";
import { songFrom } from "./sources.mjs";
import { DAYS, KENNEL, WEEKS, levelsEnding } from "./yard.mjs";

const NOW = Date.parse("2026-12-29T05:17:00Z"), DAY = 864e5;
const calendarOf = (busy) => Array.from({ length: 240 }, (_, i) => ({ date: new Date(NOW - i * DAY).toISOString().slice(0, 10), level: busy(i) ? 1 + (i % 4) : 0 }));
const calendar = calendarOf((i) => i > 0 && i % 5 === 0), empty = calendarOf(() => false);
const issue = (number, title, login = "user" + number, ageDays = 0.5, extra = {}) => ({ number, title, created_at: new Date(NOW - ageDays * DAY).toISOString(), user: { login, type: "User" }, ...extra });
const levelsFor = (d) => levelsEnding(calendar, d).levels;
const on = (issues, day = 1) => puddlesOn({ date: "2026-12-29", day, now: NOW, issues, levelsFor });

test("titles", () => {
  assert.deepEqual(wishFrom("puddle T3"), [19, 2]);
  assert.deepEqual(wishFrom("Puddle: a 7!"), [0, 6]);
  for (const t of ["puddle", "puddle Z9", "puddle A0", "puddle T33"]) { assert.ok(isPuddle(t), t); assert.equal(wishFrom(t), null, t); }
  for (const t of ["puddles are broken", "puddle bug in your code", "a puddle", "", null, "puddle T3 <script>"]) assert.ok(!isPuddle(t), String(t));
});

test("one puddle each, people only, dries after a week", () => {
  const list = [issue(1, "puddle", "ana"), issue(2, "puddle", "ana"), issue(3, "puddle", "old", 7.1), issue(4, "hello"), issue(5, "puddle", "bot", 1, { user: { login: "x[bot]", type: "Bot" } }), issue(6, "puddle", "pr", 1, { pull_request: {} }), issue(7, "puddle", "ben", 6.9)];
  assert.deepEqual(visitorsNow(list, NOW).map((i) => i.number), [1, 7]);
});

test("nobody can flood the yard, trap Noddy, or cover a contribution", () => {
  const around = ["M7", "O7", "N6", "N7", "M6", "O6", "N5", "L7", "P7", "A1", "A2", "B1"];
  const wet = on(around.map((s, i) => issue(i + 1, "puddle " + s)));
  assert.equal(wet.length, MOST);
  const set = new Set(wet.map((p) => String(p.square)));
  assert.equal(set.size, MOST);
  const seen = new Set([String(KENNEL)]), queue = [KENNEL];
  for (const [x, y] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const q = [x + a, y + b], k = String(q);
    if (q[0] < 0 || q[1] < 0 || q[0] >= WEEKS || q[1] >= DAYS || set.has(k) || seen.has(k)) continue;
    seen.add(k); queue.push(q);
  }
  assert.equal(seen.size, WEEKS * DAYS - MOST, "every dry square is reachable");
  for (const { square: [x, y] } of wet) assert.equal(levelsFor("2026-12-29")[y * WEEKS + x], 0);
});

test("rain comes without visitors, but not in the first three weeks", () => {
  let rainy = 0;
  for (let i = 0; i < 60; i++) {
    const now = NOW - i * DAY / 2, date = new Date(now).toISOString().slice(0, 10);
    const args = { date, now, issues: [], levelsFor };
    assert.equal(puddlesOn({ ...args, day: 20 }).length, 0);
    const wet = puddlesOn({ ...args, day: 100 });
    assert.deepEqual(wet, puddlesOn({ ...args, day: 100 }), "same day, same rain");
    rainy += wet.length > 0;
  }
  assert.ok(rainy > 0 && rainy < 60);
});

test("a day passes once, however often it runs", () => {
  const world = { calendar, issues: [issue(1, "puddle T3", "ana")], now: NOW };
  const first = today(newborn(1), world);
  const stored = JSON.parse(JSON.stringify(first.memory));
  const again = today(stored, { ...world, issues: [], now: NOW + 3600e3 });
  assert.equal(again.memory.day, 1);
  assert.equal(again.dark, first.dark);
  const next = today(stored, { ...world, now: NOW + DAY });
  assert.equal(next.memory.day, 2);
  assert.equal(next.memory.history.length, 2);
});

test("no contributions means a nap, not a crash", () => {
  const { memory, light } = today(newborn(1), { calendar: empty, issues: [], now: NOW });
  assert.equal(memory.history[0].average, null);
  assert.match(light, /taking a nap/);
  assert.doesNotMatch(light, /NaN|undefined|Infinity/);
});

test("drawings are clean and names are escaped", () => {
  const { light, dark } = today(newborn(2), { calendar, issues: [issue(1, "puddle", "<b>&x")], now: NOW });
  for (const svg of [light, dark]) {
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|<b>|<script/);
    assert.match(svg, /&#60;b&#62;&#38;x/);
  }
});

test("missing memory stops the run instead of starting over", () => {
  assert.throws(() => wakeUp("no-such-file.json", false, NOW), /is missing/);
  assert.equal(wakeUp("no-such-file.json", true, NOW).day, 0);
});

test("replies", () => {
  const world = { calendar, issues: [], now: NOW };
  const mine = issue(9, "puddle D4", "ana");
  assert.match(replyTo(mine, world), /puddle at [A-Z][1-7] now/);
  assert.match(replyTo(issue(10, "puddle", "ana", 0), { ...world, issues: [mine] }), /already have/);
  const crowd = Array.from({ length: MOST }, (_, i) => issue(i + 1, "puddle"));
  assert.match(replyTo(issue(20, "puddle", "late", 0), { ...world, issues: crowd }), /already has 8/);
  assert.equal(squareName([19, 2]), "T3");
});

test("reads the song from the Spotify card", () => {
  const card = (state, song) => `<div class="playing">${state} on <img src="data:image/png;base64, iVBORlogo" /></div><div class="artist">Tom &amp; Co</div><div class="song">${song}</div><img src="data:image/png;base64, /9j/cover==" />`;
  assert.deepEqual(songFrom(card("Now playing", "It&#39;s &lt;Fine&gt;")), { title: "It's <Fine>", artist: "Tom & Co", playing: true, cover: "data:image/jpeg;base64,/9j/cover==" });
  assert.equal(songFrom(card("Recently played", "x")).playing, false);
  assert.equal(songFrom("<svg>Invalid Spotify access_token</svg>"), null);
});

test("cards cope with odd data", () => {
  const song = { title: "<script>&" + "long ".repeat(30), artist: "a".repeat(90), playing: true, cover: "data:image/jpeg;base64,AA" };
  const duo = (streak, courses) => campfireCard({ streak, xp: 5, courses }, "dark");
  const one = { title: "Klingon", code: "tlh", xp: 1 };
  for (const svg of [recordCard(song, "dark"), recordCard(null, "light"), duo(0, []), duo(99999, [one, one, one, one]), duo(716, [one])]) {
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|<script/);
  }
});
