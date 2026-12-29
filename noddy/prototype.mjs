/**
 * Local preview only: node prototype.mjs calendar.json
 * Lives the next 100 days using the same code as the daily run, starting from the real
 * yard. Future contributions are a guess: the last 14 weeks repeated.
 * Raises ten dogs and draws the most typical one, so the preview is not a lucky pick.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { today } from "./live.mjs";
import { newborn } from "./train.mjs";

const DAYS = 100, DOGS = 10;
const file = isMainThread ? process.argv[2] : workerData.file;
const calendar = JSON.parse(readFileSync(file, "utf8"));
const start = Date.parse(calendar.at(-1).date + "T05:17:00Z");
const timeOf = (day) => start + (day - 1) * 864e5;
for (let day = 2; day <= DAYS; day++) {
  calendar.push({ date: new Date(timeOf(day)).toISOString().slice(0, 10), level: calendar[calendar.length - 98].level });
}
const visitor = (number, title, login) => ({ number, title, created_at: new Date(timeOf(DAYS) - 36e5).toISOString(), user: { login, type: "User" } });
const issues = [visitor(1, "puddle V5", "visitor-one"), visitor(2, "puddle", "visitor-two")]; // both arrive for the last day

if (!isMainThread) {
  let memory = newborn(workerData.seed);
  const drawings = {};
  for (let day = 1; day <= DAYS; day++) {
    const { memory: next, light, dark } = today(memory, { calendar, issues, now: timeOf(day) });
    memory = next;
    drawings[day] = { light, dark };
  }
  parentPort.postMessage({ seed: workerData.seed, history: memory.history, drawings });
} else {
  const dogs = await Promise.all(Array.from({ length: DOGS }, (_, i) => new Promise((resolve, reject) => {
    new Worker(fileURLToPath(import.meta.url), { workerData: { seed: i + 1, file } }).once("message", resolve).once("error", reject);
  })));
  const median = (v) => v.sort((a, b) => a - b)[v.length >> 1];
  const typical = dogs[0].history.map((_, i) => median(dogs.map((d) => d.history[i].average)));
  const distance = (d) => d.history.reduce((s, h, i) => s + Math.abs(h.average - typical[i]), 0);
  const dog = dogs.reduce((a, b) => (distance(a) <= distance(b) ? a : b));

  // The first shower after he has mastered the yard, and the day before the visitors come.
  const wet = dog.history.find((h, i) => h.day > 30 && h.puddles > 0 && dog.history[i - 1].puddles === 0).day;
  const cards = [
    ["Learning the yard", [[1, "Day 1. Has no idea."], [10, "Day 10. Starting to follow his nose."], [30, "Day 30. Knows what he is doing."]]],
    ["Nobody visits, so it rains", [[wet, `Day ${wet}. A shower leaves a pond.`], [DAYS - 1, `Day ${DAYS - 1}. Blue bands are days with puddles. No visitors so far.`]]],
    ["Then two people visit (made-up names)", [[DAYS, `Day ${DAYS}. Each visitor adds one puddle by opening an issue.`]]],
  ];
  mkdirSync("preview", { recursive: true });
  for (const [, list] of cards) for (const [day] of list) {
    for (const theme of ["dark", "light"]) writeFileSync(`preview/day-${day}-${theme}.svg`, dog.drawings[day][theme]);
    const h = dog.history[day - 1];
    console.log(`day ${day}: found ${h.found}/${h.total}, bumps ${h.bumps}, average ${Math.round(100 * h.average)}%, puddles ${h.puddles}`);
  }
  for (const d of [1, 10, 20, 30, 50, 70, 90, 99]) {
    const v = dogs.map((x) => Math.round(100 * x.history[d - 1].average)).sort((a, b) => a - b);
    console.log(`day ${d}, ten dogs: median ${v[5]}%, range ${v[0]} to ${v[9]}%`);
  }
  const late = dogs.flatMap((d) => d.history.slice(40)).map((h) => h.bumps).sort((a, b) => a - b);
  console.log(`bumps per walk after day 40: median ${late[late.length >> 1]}, 95th percentile ${late[(late.length * 0.95) | 0]}, worst ${late.at(-1)}`);
  const figure = ([d, note]) => `<figure><img data-day="${d}" src="day-${d}-dark.svg" alt="Noddy on day ${d}"><figcaption>${note}</figcaption></figure>`;
  writeFileSync("preview/index.html", `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Noddy preview</title>
<style>
body{margin:0;padding:24px;font:15px/1.5 "Segoe UI",system-ui,sans-serif;background:#010409;color:#f0f6fc}
body.light{background:#f6f8fa;color:#1f2328}
h1{font-size:22px;margin:0}h2{font-size:17px;margin:32px 0 12px}p{max-width:75ch;margin:6px 0}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr));gap:16px}
figure{margin:0}img{width:100%;display:block}figcaption{padding-top:6px}
button{font:inherit;padding:6px 12px;border-radius:6px;border:1px solid #8b949e;background:none;color:inherit;cursor:pointer;margin-top:10px}
</style>
<h1>Noddy preview</h1>
<p>The next ${DAYS} days, simulated with the same code as the daily run. It starts from your real yard and guesses future contributions by repeating your last 14 weeks. Ten dogs were raised and this is the most typical one, not the best.</p>
<button type="button">Switch light / dark</button>
${cards.map(([title, list]) => `<h2>${title}</h2><div class="row">${list.map(figure).join("")}</div>`).join("\n")}
<script>
document.querySelector("button").onclick = () => {
  const theme = document.body.classList.toggle("light") ? "light" : "dark";
  for (const i of document.images) i.src = "day-" + i.dataset.day + "-" + theme + ".svg";
};
</script></html>`);
}
