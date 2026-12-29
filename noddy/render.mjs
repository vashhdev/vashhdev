/** Draws one day of Noddy's training as a self-contained animated SVG (CSS only, no scripts). */
import { readFileSync } from "node:fs";
import { DAYS, KENNEL, MOVES, WEEKS } from "./yard.mjs";

export const SPRITES = JSON.parse(readFileSync(new URL("./sprites.json", import.meta.url), "utf8"));

export const THEMES = {
  dark: {
    bg: "#0d1117", border: "#30363d", title: "#f0f6fc", text: "#9198a1", grid: "#21262d", fence: "#6b5138",
    cells: ["#151b23", "#033a16", "#196c2e", "#2ea043", "#56d364"], line: "#d9803f", water: "#1f6feb", shine: "#79c0ff",
  },
  light: {
    bg: "#ffffff", border: "#d1d9e0", title: "#1f2328", text: "#59636e", grid: "#e6eaef", fence: "#b08d67",
    cells: ["#eff2f5", "#aceebb", "#4ac26b", "#2da44e", "#116329"], line: "#b8602a", water: "#54aeff", shine: "#ddf4ff",
  },
};

const WIDTH = 838, HEIGHT = 488;
const PITCH = 30, CELL = 26, LEFT = 34, TOP = 112;
const YARD_W = WEEKS * PITCH - (PITCH - CELL), YARD_H = DAYS * PITCH - (PITCH - CELL);
const STEP = 0.15, REST = 3.5; // seconds per square, and for the pose at the end
const SCALE = 1.6;

const BONE = [".OO.......OO.", "OWWO.....OWWO", "OWWWOOOOOWWWO", ".OWWWWWWWWWO.", "OWWWOOOOOWWWO", "OWWO.....OWWO", ".OO.......OO."];
export const HOUSE = [
  "........RR........", ".......RrrR.......", "......RrrrrR......", ".....RrrrrrrR.....", "....RrrrrrrrrR....",
  "...RrrrrrrrrrrR...", "..RrrrrrrrrrrrrR..", ".RRRRRRRRRRRRRRRR.", "...BbbbbbbbbbbB...", "...BbbbDDDDbbbB...",
  "...BbbDDDDDDbbB...", "...BbbDDDDDDbbB...", "...BbbDDDDDDbbB...", "...BbbDDDDDDbbB...",
];
const INK = { O: "#5b3a21", W: "#fff3dc", R: "#7a1f22", r: "#c93a3e", B: "#5b3a21", b: "#b98350", D: "#26130f", F: "#e2572b", y: "#f8a334", w: "#ffe9a8" };

export const pixels = (rows, ink = INK) => {
  const d = {};
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/([A-Za-z])\1*/g)) d[m[1]] = (d[m[1]] ?? "") + `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`;
  });
  return Object.entries(d).map(([k, p]) => `<path fill="${ink[k]}" d="${p}"/>`).join("");
};

const n = (v) => +v.toFixed(2);
const cx = (x) => LEFT + x * PITCH + CELL / 2;
const cy = (y) => TOP + y * PITCH + CELL / 2;

export function strip(name, cls) {
  const { w, h, frames, paths } = SPRITES[name];
  const art = Object.entries(paths).map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("");
  return `<g class="${cls}"><svg x="${-w / 2}" y="${-h}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="hidden"><g class="f-${name}">${art}</g></svg></g>`;
}
export const stripCss = (name) => {
  const { w, frames, fps } = SPRITES[name];
  return `@keyframes f-${name}{to{transform:translateX(${-w * frames}px)}}.f-${name}{animation:f-${name} ${n(frames / fps)}s steps(${frames}) infinite}`;
};

export const escape = (t) => String(t).replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

const poseFor = ({ found, total }) => {
  if (total === 0) return "sleep"; // no contributions in 26 weeks, no treats, nothing to get up for
  const share = found / total;
  return share >= 0.8 ? "playbow" : share >= 0.4 ? "pant" : share > 0 ? "sit" : "lie";
};

/** "Puddles: 4 from rain, 1 each from ana and ben" */
function puddleLine(puddles) {
  if (!puddles.length) return "No puddles today";
  const people = puddles.filter((p) => p.by).map((p) => p.by), rain = puddles.length - people.length;
  const named = people.length > 3 ? [...people.slice(0, 2), `${people.length - 2} more`] : people;
  const list = named.length > 1 ? `${named.slice(0, -1).join(", ")} and ${named.at(-1)}` : named[0];
  return "Puddles: " + [rain && `${rain} from rain`, people.length && `${people.length} from ${list}`].filter(Boolean).join(", ");
}

function chart(c, history, randomDog) {
  const x0 = LEFT + 34, x1 = LEFT + YARD_W - 44, y0 = HEIGHT - 34, y1 = HEIGHT - 104;
  const today = history.at(-1).day, span = Math.max(30, today);
  const X = (d) => n(x0 + ((d - 1) / (span - 1)) * (x1 - x0)), Y = (v) => n(y0 - v * (y0 - y1));
  const out = [`<text x="${LEFT}" y="${y1 - 16}" class="t s">How many of the treats he finds, on an average walk</text>`];

  const wetDays = history.filter((h) => h.puddles > 0).map((h) => h.day);
  if (wetDays.length) {
    const half = (x1 - x0) / (span - 1) / 2;
    const clamp = (v) => n(Math.min(x1, Math.max(x0, v)));
    const bands = [];
    for (const d of wetDays) {
      if (bands.length && bands.at(-1)[1] === d - 1) bands.at(-1)[1] = d;
      else bands.push([d, d]);
    }
    for (const [a, b] of bands) out.push(`<rect x="${clamp(X(a) - half)}" y="${y1}" width="${n(clamp(X(b) + half) - clamp(X(a) - half))}" height="${y0 - y1}" fill="${c.water}" opacity=".2"/>`);
    out.push(`<rect x="${x1 - 78}" y="${y1 - 25}" width="10" height="10" rx="2" fill="${c.water}" opacity=".35"/><text x="${x1 - 62}" y="${y1 - 16}" class="t xs">puddle days</text>`);
  }
  for (const v of [0, 0.5, 1]) {
    out.push(`<path d="M${x0} ${Y(v)}H${x1}" stroke="${c.grid}"/><text x="${x0 - 8}" y="${Y(v) + 4}" class="t xs" text-anchor="end">${v * 100}%</text>`);
  }
  if (randomDog !== null) out.push(`<path d="M${x0} ${Y(randomDog)}H${x1}" stroke="${c.text}" stroke-dasharray="2 4"/><text x="${x1 + 6}" y="${Y(randomDog) + 4}" class="t xs">luck</text>`);
  const every = [5, 10, 25, 50, 100, 250, 500, 1000].find((e) => span / e <= 12) ?? 2500;
  for (let d = every; d <= span; d += every) out.push(`<text x="${X(d)}" y="${y0 + 18}" class="t xs" text-anchor="middle">${d}</text>`);
  out.push(`<text x="${x0}" y="${y0 + 18}" class="t xs" text-anchor="middle">Day 1</text>`);

  const scored = history.filter((h) => h.average !== null), last = scored.at(-1);
  if (scored.length > 1) out.push(`<polyline points="${scored.map((h) => `${X(h.day)},${Y(h.average)}`).join(" ")}" fill="none" stroke="${c.line}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
  if (last) {
    const right = X(last.day) > x1 - 30, near = randomDog !== null && Math.abs(last.average - randomDog) < 0.16;
    out.push(`<circle cx="${X(last.day)}" cy="${Y(last.average)}" r="4.5" fill="${c.line}" stroke="${c.bg}" stroke-width="2"/>`);
    // Beside the dot at the right edge, above it elsewhere, and clear of the word "luck"
    out.push(`<text x="${X(last.day) + (right && !near ? 9 : 0)}" y="${Y(last.average) + (right && !near ? 4 : -11)}" class="h s" stroke="${c.bg}" stroke-width="4" paint-order="stroke" text-anchor="${right && !near ? "start" : "middle"}">${Math.round(last.average * 100)}%</text>`);
  }
  return out.join("");
}

/**
 * result, path: from liveOneDay. levels, start: from levelsEnding. history: every day so far.
 * puddles: [{ square, by }]. randomDog: share a random dog finds, or null when there are no treats.
 */
export function render({ result, path, levels, start, puddles, history, randomDog }, theme) {
  const kennel = KENNEL;
  const c = THEMES[theme];
  const total = path.length * STEP + REST;
  const pct = (seconds) => n((100 * seconds) / total);
  const css = [
    `text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}`,
    `.h{fill:${c.title};font-weight:600}.t{fill:${c.text}}.l{font-size:20px}.m{font-size:14px}.s{font-size:12px}.xs{font-size:11px}.n{font-size:10px}`,
  ];

  // Where Noddy is, which way he faces, and when he stops to pose.
  const spot = ([x, y]) => [cx(x), cy(y) + 11];
  const put = (p) => `transform:translate(${n(p[0])}px,${n(p[1])}px)`;
  const move = [`0%{${put(spot(kennel))}}`], face = ["0%{transform:scaleX(1)}"];
  let facing = 1, bumps = 0;
  path.forEach(({ from, to, action, bump }, i) => {
    const [mx, my] = MOVES[action], a = spot(from);
    if (mx && mx !== facing) { facing = mx; face.push(`${pct(i * STEP)}%{transform:scaleX(${mx})}`); }
    if (bump) move.push(`${pct((i + 0.5) * STEP)}%{${put([a[0] + mx * 9, a[1] + my * 9])}}`);
    const next = path[i + 1];
    if (!bump && next && !next.bump && next.action === action) return; // same direction, one long run
    move.push(`${pct((i + 1) * STEP)}%{${put(spot(to))}}`);
  });
  move.push(`100%{${put(spot(path.at(-1)?.to ?? kennel))}}`);
  const pose = poseFor(result), stop = pct(path.length * STEP);
  css.push(
    `@keyframes move{${move.join("")}}.move{animation:move ${n(total)}s linear infinite}`,
    `@keyframes face{${face.join("")}}.face{animation:face ${n(total)}s step-end infinite}`,
    `@keyframes go{0%{opacity:1}${stop}%,100%{opacity:0}}.go{animation:go ${n(total)}s step-end infinite}`,
    `@keyframes rest{0%{opacity:0}${stop}%,100%{opacity:1}}.rest{opacity:0;animation:rest ${n(total)}s step-end infinite}`,
    ...new Set(["run", pose].map(stripCss)),
  );

  const ateAt = new Map();
  path.forEach((s, i) => { if (s.ate) ateAt.set(s.to.join(), (i + 1) * STEP); });
  const wet = new Set(puddles.map((p) => String(p.square)));
  const grass = [], treats = [], months = [];
  let lastMonth = null;
  for (let x = 0; x < WEEKS; x++) {
    const d = new Date(start + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + 7 * x);
    const month = d.toLocaleString("en", { month: "short", timeZone: "UTC" });
    if (month !== lastMonth && (lastMonth !== null || d.getUTCDate() <= 14)) months.push(`<text x="${LEFT + x * PITCH}" y="${TOP - 34}" class="t xs">${month}</text>`);
    lastMonth = month;
    for (let y = 0; y < DAYS; y++) {
      const level = levels[y * WEEKS + x], px = LEFT + x * PITCH, py = TOP + y * PITCH, key = `${x},${y}`;
      const square = (fill, extra = "") => `<rect x="${px}" y="${py}" width="${CELL}" height="${CELL}" rx="4" fill="${fill}"${extra}/>`;
      if (level === 255) { grass.push(square("none", ` stroke="${c.cells[0]}"`)); continue; }
      grass.push(square(c.cells[0]));
      if (wet.has(key)) {
        grass.push(`<ellipse cx="${px + 13}" cy="${py + 14}" rx="12" ry="9" fill="${c.water}"/><path d="M${px + 7} ${py + 11}h7M${px + 13} ${py + 16}h6" stroke="${c.shine}" stroke-width="2" stroke-linecap="round"/>`);
      } else if (level > 0) {
        const t = ateAt.get(key), id = `e${x}_${y}`;
        if (t !== undefined) css.push(`@keyframes ${id}{0%,${pct(t)}%{opacity:1}${n(pct(t) + 0.4)}%,100%{opacity:0}}.${id}{animation:${id} ${n(total)}s linear infinite}`);
        treats.push(`<g${t !== undefined ? ` class="${id}"` : ""}>${square(c.cells[level])}<use href="#bone" x="${px + 4}" y="${py + 8}"/></g>`);
      }
    }
  }

  // Square names, so visitors can say where a puddle should go.
  const names = [];
  for (let x = 0; x < WEEKS; x++) names.push(`<text x="${cx(x)}" y="${TOP - 18}" text-anchor="middle">${String.fromCharCode(65 + x)}</text>`);
  for (let y = 0; y < DAYS; y++) names.push(`<text x="${LEFT - 21}" y="${cy(y) + 4}" text-anchor="middle">${y + 1}</text>`);

  // Fence with a gap at the kennel.
  const fx = LEFT - 9, fy = TOP - 9, fw = YARD_W + 18, fh = YARD_H + 18, gap = cx(kennel[0]);
  const posts = [];
  for (let x = fx; x <= fx + fw + 1; x += fw / 40) {
    posts.push(`M${n(x)} ${fy - 4}v8`);
    if (Math.abs(x - gap) > 20) posts.push(`M${n(x)} ${fy + fh - 4}v8`);
  }
  for (let y = fy + fh / 12; y < fy + fh - 5; y += fh / 12) posts.push(`M${fx} ${n(y - 4)}v8M${fx + fw} ${n(y - 4)}v8`);
  const fence = `<path d="M${gap - 20} ${fy + fh}H${fx}V${fy}H${fx + fw}V${fy + fh}H${gap + 20}" fill="none" stroke="${c.fence}" stroke-width="2"/><path d="${posts.join("")}" stroke="${c.fence}" stroke-width="4"/>`;

  const bumped = result.bumps === 0 ? "" : ` and bumped into things ${result.bumps === 1 ? "once" : `${result.bumps} times`}`;
  const summary = result.total === 0
    ? "There are no treats in the yard right now, so he is taking a nap."
    : `He found ${result.found} of ${result.total} treats on today's walk${bumped}.`;
  const puddleText = escape(puddleLine(puddles));
  css.push("@media (prefers-reduced-motion:reduce){*{animation:none!important}}");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="a b">
<title id="a">Noddy's yard, day ${result.day} of training</title><desc id="b">${summary} ${puddleText}.</desc>
<style>${css.join("\n")}</style>
<defs><g id="bone"><g transform="scale(1.4)" shape-rendering="crispEdges">${pixels(BONE)}</g></g></defs>
<rect x=".5" y=".5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="6" fill="${c.bg}" stroke="${c.border}"/>
<text x="${LEFT}" y="36" class="h l">Noddy's yard, day ${result.day} of training</text>
<text x="${LEFT}" y="57" class="t m">${summary}</text>
<text x="${LEFT + YARD_W}" y="36" class="t s" text-anchor="end">${puddleText}</text>
${months.join("")}<g class="t n">${names.join("")}</g>
${grass.join("")}
${treats.join("")}
${fence}
<g transform="translate(${gap - 27} ${fy + fh - 6}) scale(3)" shape-rendering="crispEdges">${pixels(HOUSE)}</g>
<g class="move" style="${put(spot(kennel))}"><g class="face"><g transform="scale(${SCALE})" shape-rendering="crispEdges">${strip("run", "go")}${strip(pose, "rest")}</g></g></g>
${chart(c, history, randomDog)}
</svg>
`;
}
