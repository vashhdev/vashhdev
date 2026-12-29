/**
 * The parts of the profile page that do not change every day: the hello banner,
 * project cards and link signs. Run "node page.mjs" to redraw them into assets/.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { rng } from "./brain.mjs";
import { ME, ME_INK } from "./cards.mjs";
import { HOUSE, SPRITES, THEMES, escape, pixels, strip } from "./render.mjs";

const FONT = `text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}`;
const STILL = "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";
const svg = (w, h, title, css, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="a">\n<title id="a">${escape(title)}</title>\n<style>${FONT}${css}\n${STILL}</style>\n${body}\n</svg>\n`;

/** The same head as by the campfire, looking at the visitor, on a standing body. */
const STANDING = [
  ...ME.slice(0, 13), ME[13].replaceAll("WWPP", "WPPW"), ...ME.slice(14, 25),
  "...TTTTTTTTTTTTTTTTTTTTTTT....",
  ...Array(8).fill("...TTTTDTTTTTTTTTTTTTTD......."),
  "...SSS.DTTTTTTTTTTTTTTD.......",
  ".......JJJJJJJJJJJJJJJJ.......",
  ...Array(8).fill(".......JJJJJJJ..JJJJJJJ......."),
  ...Array(2).fill("......KKKKKKKK..KKKKKKKK......"),
];

/** Upper arm, from the shoulder down to a bent elbow. Same grid as STANDING, but wider. */
const SHOULDER = [
  ...Array(24).fill(""),
  "                       TTT",
  "                       TTTTT",
  "                       TTTTTTTTT",
  "                        TTTTTTTT",
  "                         TTTTTTT",
  "                          DDDDD",
];
/** Open hand and forearm, straight up. The thumb is on the side of his head. */
const FOREARM = [
  "   SSS ", "  SLSLS", "  SLSLS", "  SLSLS", "S SSSSS", "SSSSSSS", " SSSSSS", "  SSSS ",
  "  tTTT ", "  tTTT ", "  tTTT ", "  tTTT ", "  tTTT ", "  tTTT ", "  tTTT ",
];
const WAVE = [-1, 1, 3]; // how far the fingertips lean, in pixels
/** Leans the forearm by moving whole rows sideways, so every pixel stays square. */
const waving = (lean) => [
  ...Array(12).fill(""),
  ...FOREARM.map((row, i) => " ".repeat(26 + Math.round((lean * (FOREARM.length - 1 - i)) / (FOREARM.length - 1))) + row),
];

const GREETINGS = ["Hi!", "こんにちは!", "Hallo!", "¡Hola!"];
const CLOUD = "M3 0h6v1h3v1h3v1h2v3h-17v-3h1v-1h2z";

export function hello(theme) {
  const W = 838, H = 236, c = THEMES[theme], night = theme === "dark", random = rng(3), S = 2.6, ground = H - 14;
  const turn = 2.8, all = turn * GREETINGS.length, w = SPRITES.paw.w;
  const css = `.h{fill:${c.title};font-weight:700}.b{fill:${c.title}}.t{fill:${c.text}}
@keyframes p0{0%,22%{opacity:1}23%,100%{opacity:0}}@keyframes p1{0%,22%{opacity:0}23%,46%{opacity:1}47%,72%{opacity:0}73%,100%{opacity:1}}@keyframes p2{0%,46%{opacity:0}47%,72%{opacity:1}73%,100%{opacity:0}}
.pose{opacity:0;animation-duration:1s;animation-timing-function:step-end;animation-iteration-count:infinite}.p0{animation-name:p0}.p1{opacity:1;animation-name:p1}.p2{animation-name:p2}
@keyframes f-paw{0%{transform:translateX(0)}22%{transform:translateX(-${w}px)}30%{transform:translateX(-${2 * w}px)}44%{transform:translateX(-${w}px)}52%{transform:translateX(-${2 * w}px)}72%{transform:translateX(-${w}px)}80%,100%{transform:translateX(0)}}.f-paw{animation:f-paw 2.6s step-end infinite}
@keyframes say{0%{opacity:0}2%,20%{opacity:1}23%,100%{opacity:0}}.say{opacity:0;animation:say ${all}s linear infinite}.say.first{opacity:1}
@keyframes blink{0%,94%{opacity:0}95%,97%{opacity:1}98%,100%{opacity:0}}.blink{opacity:0;animation:blink 4.3s step-end infinite}
@keyframes star{to{opacity:.15}}.star{animation:star 2.4s ease-in-out infinite alternate}
@keyframes drift{from{transform:translateX(-14px)}to{transform:translateX(20px)}}.drift{animation:drift 14s ease-in-out infinite alternate}
@keyframes fly{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}60%{opacity:.3}80%{opacity:1}100%{opacity:0;transform:translate(26px,-30px)}}.fly{opacity:0;animation:fly 6s ease-in-out infinite}`;

  const sky = night
    ? Array.from({ length: 44 }, () => [Math.round(20 + random() * 730), Math.round(12 + random() * 70)]).filter(([x, y]) => y < 42 || x > 380).map(([x, y]) => `<rect class="star" style="animation-delay:-${(random() * 5).toFixed(1)}s" x="${x}" y="${y}" width="2" height="2" fill="${c.title}" opacity=".6"/>`).join("") +
      `<circle cx="786" cy="50" r="21" fill="#ffe9c4"/><circle cx="779" cy="44" r="4" fill="#ecd0a0"/><circle cx="792" cy="57" r="5.5" fill="#ecd0a0"/><circle cx="794" cy="41" r="2.5" fill="#ecd0a0"/>`
    : `<circle cx="786" cy="50" r="38" fill="#ffd27a" opacity=".3"/><circle cx="786" cy="50" r="22" fill="#ffc24d"/>` +
      [[402, 26, 3.2], [660, 30, 2.6]].map(([x, y, s], i) => `<g class="drift" style="animation-delay:-${i * 6}s"><path transform="translate(${x} ${y}) scale(${s})" d="${CLOUD}" fill="#e6edf5" shape-rendering="crispEdges"/></g>`).join("");
  const flies = night ? [[470, 178], [520, 196], [668, 170], [410, 190], [748, 150]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><rect class="fly" style="animation-delay:-${i * 1.3}s" width="3" height="3" fill="#ffd866"/></g>`).join("") : "";

  const fence = [];
  for (let x = 14; x < W; x += 26) fence.push(`M${x} ${ground - 27}h7v30h-7z`);
  const blades = [];
  for (let x = 4; x < W - 4; x += 7) {
    const h = 4 + Math.round(random() * 5) * 2;
    blades.push(`<rect x="${x}" y="${ground - h + 3}" width="4" height="${h + 4}" fill="${c.cells[2 + ((random() * 3) | 0)]}"/>`);
  }
  const mx = 566, my = ground + 3 - STANDING.length * S;
  const bubbles = GREETINGS.map((g, i) => `<g class="say${i ? "" : " first"}" style="animation-delay:${(i * turn).toFixed(1)}s"><path d="M474 60h90a9 9 0 0 1 9 9v16a9 9 0 0 1-9 9h-3l5 11l-17-11h-75a9 9 0 0 1-9-9v-16a9 9 0 0 1 9-9z" fill="${c.bg}" stroke="${c.text}" stroke-width="1.5"/><text x="519" y="82" class="b" font-size="15" font-weight="600" text-anchor="middle">${g}</text></g>`).join("");

  return svg(W, H, "Hi, I'm Vashistha. I build things that learn while you watch. Noddy, a brown doberman, is waving his paw next to me.", css, `
<defs><clipPath id="card"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="5"/></clipPath>
<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8a334" stop-opacity="0"/><stop offset="1" stop-color="#f8a334" stop-opacity="${night ? 0.2 : 0.28}"/></linearGradient></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${c.bg}" stroke="${c.border}"/>
<g clip-path="url(#card)"><rect y="90" width="${W}" height="${H - 90}" fill="url(#dusk)"/>${sky}
<path d="M0 ${ground - 20}h${W}M0 ${ground - 8}h${W}" stroke="${c.fence}" stroke-width="4" opacity=".75"/><path d="${fence.join("")}" fill="${c.fence}"/>
<g transform="translate(756 ${ground + 2 - HOUSE.length * 3.6}) scale(3.6)" shape-rendering="crispEdges">${pixels(HOUSE)}</g>
${blades.join("")}<rect y="${ground + 2}" width="${W}" height="14" fill="${c.cells[2]}"/>${flies}
<text x="34" y="82" class="h" font-size="34">Hi, I'm Vashistha</text>
<text x="35" y="114" class="b" font-size="17">I build things that learn while you watch.</text>
<text x="35" y="140" class="t" font-size="15">And this is Noddy.</text>
<g transform="translate(${mx} ${my.toFixed(1)}) scale(${S})" shape-rendering="crispEdges">${pixels(STANDING, ME_INK)}<path class="blink" d="M9 13h4v1h-4zM17 13h4v1h-4z" fill="${ME_INK.L}"/>
${pixels(SHOULDER, ME_INK)}${WAVE.map((lean, i) => `<g class="pose p${i}">${pixels(waving(lean), ME_INK)}</g>`).join("")}</g>
<g transform="translate(712 ${ground + 3}) scale(-${S} ${S})" shape-rendering="crispEdges">${strip("paw", "dog")}</g>
${bubbles}</g>`);
}

// ---- project cards ----

const ART_INK = { O: "#5b3a21", W: "#fff3dc", w: "#cfc3ad", b: "#b98350", G: "#2ea043", g: "#56d364", r: "#c93a3e", D: "#26130f", B: "#2468c9", L: "#79c0ff", y: "#f8a334", Y: "#ffe9a8", S: "#8b949e", s: "#c9d1d9" };
const DRONE = ["sss.....sss", ".S.......S.", ".SGGGGGGGS.", "..GGyyyGG..", "...GGGGG..."];
const ROOM = [
  "OOOOOOOOOOOOOOOO", "ObbbbbbbbbbbbbbO", "ObOOOObbbbbbbbbO", "ObOLLObbOOOOObbO", "ObOLLObbOgggObbO", "ObOOOObbOgGgObbO", "ObbbbbbbOOOOObbO",
  "ObybbbbbbbObbbbO", "OyyybGGGGGGGGGbO", "ObObbGbbbbbbbGbO", "ObObbGbbrrrbbGbO", "ObObbGbbrrrbbGbO", "OOOOOOOOOOOOOOOO",
];
const PAPER = [
  "..OOOOOOOOO.....", "..OWWWWWWWOO....", "..OWwwwwWWWOO...", "..OWWWWWWWWWO...", "..OWwwwwwwwWO...", "..OWWWWWWWWWO...", "..OWwwwwwWWWOGG.",
  "..OWWWWWWWWWGGG.", "..OWwwwGGWWGGG..", "..OWWWWGGGGGGO..", "..OWwwwWGGGGWO..", "..OWWWWWWGGWWO..", "..OOOOOOOOOOOO..",
];
const TV = [
  "...O........O...", "....O......O....", ".....O....O.....", "OOOOOOOOOOOOOOOO", "ObbbbbbbbbbbbbbO", "ObDDDDDDDDDDbrbO", "ObDDDyyDDDDDbbbO",
  "ObDDDyyyyDDDbrbO", "ObDDDyyyyDDDbbbO", "ObDDDyyDDDDDbObO", "ObDDDDDDDDDDbObO", "ObbbbbbbbbbbbbbO", "OOOOOOOOOOOOOOOO", "..OO........OO..",
];
const art = (rows, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" shape-rendering="crispEdges">${pixels(rows, ART_INK)}</g>`;

export const PROJECTS = [
  { id: "hivemind", title: "HIVEMIND", lines: ["24 drones share one brain and learn to fly", "right in front of you, from zero."], picture: () => [[20, 24, 0], [48, 40, 0.5], [22, 60, 0.9]].map(([x, y, d]) => `<g class="bob" style="animation-delay:-${d}s">${art(DRONE, x, y, 2.6)}</g>`).join("") },
  { id: "room", title: "My room, in 3D", lines: ["Modelled in Blender, built with Three.js.", "Come in and look around."], picture: () => art(ROOM, 22, 27, 3.4) },
  { id: "petition", title: "Petition Check", lines: ["Helps people spot missing facts before they", "ask a court for protection. Team project."], picture: () => art(PAPER, 21, 26, 3.4) },
  { id: "reanime", title: "reanime", lines: ["Anime straight from your terminal.", "One line to install, zero dependencies."], picture: () => art(TV, 22, 23, 3.4) },
];

export function projectCard({ title, lines, picture }, theme) {
  const c = THEMES[theme], W = 412, H = 98;
  return svg(W, H, `${title}. ${lines.join(" ")}`, `.h{fill:${c.title};font-weight:600}.t{fill:${c.text}}@keyframes bob{to{transform:translateY(-4px)}}.bob{animation:bob 1.1s ease-in-out infinite alternate}`, `
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${c.bg}" stroke="${c.border}"/>
<rect x="12" y="12" width="74" height="74" rx="6" fill="${c.cells[0]}"/>${picture()}
<text x="102" y="35" class="h" font-size="15">${escape(title)}</text>
${lines.map((l, i) => `<text x="102" y="${57 + i * 18}" class="t" font-size="12.5">${escape(l)}</text>`).join("")}
<path d="M390 45l5 5l-5 5" fill="none" stroke="${c.line}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
}

// ---- link signs ----

export function sign(label, i) {
  const W = 128, H = 42;
  return svg(W, H, label, ".h{fill:#3a2212;font-weight:600}", `
<g transform="rotate(${[-1.4, 1.2, -0.8, 1.5, -1.1][i % 5]} ${W / 2} ${H / 2})"><path d="M7 7h102l12 14l-12 14h-102z" fill="#c99561" stroke="#5b3a21" stroke-width="2" stroke-linejoin="round"/><path d="M14 14h30M62 29h36" stroke="#b27f4c" stroke-width="1.5"/><circle cx="14" cy="21" r="2" fill="#5b3a21"/>
<text x="${W / 2 - 1}" y="26" class="h" font-size="14" text-anchor="middle">${escape(label)}</text></g>`);
}
export const SIGNS = ["LinkedIn", "Email", "Bluesky", "Instagram", "Discord"];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL("./assets/", import.meta.url);
  mkdirSync(out, { recursive: true });
  const save = (name, text) => writeFileSync(new URL(name + ".svg", out), text);
  for (const [theme, end] of [["light", ""], ["dark", "-dark"]]) {
    save("hello" + end, hello(theme));
    for (const p of PROJECTS) save(p.id + end, projectCard(p, theme));
  }
  SIGNS.forEach((s, i) => save("sign-" + s.toLowerCase(), sign(s, i)));
}
