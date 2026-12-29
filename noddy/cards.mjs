/** Small scenes in the style of Noddy's yard: a record player or radio (Spotify) and a campfire (Duolingo). */
import { rng } from "./brain.mjs";
import { SPRITES, THEMES, escape, pixels, strip, stripCss } from "./render.mjs";

export const W = 412, H = 200;
const FONT = `text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}`;

const RADIO = [
  "....OOOOOOOOOO....", "...O..........O...", "OOOOOOOOOOOOOOOOOO", "OrrrrrrrrrrrrrrrrO", "OrDDDrWWWWWWrDDDrO",
  "ODDbDDWbWWbWDDbDDO", "ODbbbDrrrrrrDbbbDO", "ODDbDDrWrWrWDDbDDO", "OrDDDrrrrrrrrDDDrO", "OOOOOOOOOOOOOOOOOO",
];
const FLAMES = [
  ["....F......", "....FF.....", "...FFF..F..", "...FyF.FF..", "..FFyyFFF..", "..FyyyyFF..", ".FFyyyyyFF.", ".FyywwyyFF.", ".FyywwwyyF.", ".FFywwwyFF.", "..FyywwyF..", "...FFFFF..."],
  ["......F....", ".....FF....", "..F..FFF...", "..FF.FyF...", "..FFFyyFF..", "..FFyyyyF..", ".FFyyyyyFF.", ".FFyywwyyF.", ".FyywwwyyF.", ".FFywwwyFF.", "..FywwyyF..", "...FFFFF..."],
  ["...........", ".....F.....", "....FFF....", "...FFyF.F..", "...FyyFFF..", "..FFyyyFF..", ".FFyyyyyFF.", ".FyyywwyyF.", ".FyywwwwyF.", ".FFywwwyFF.", "..FyywyyF..", "...FFFFF..."],
];
const NOTE = "M3 0h3v1h-3zM3 1h1v5h-1zM6 1h1v2h-1zM1 5h3v1h-3zM0 6h4v1h-4zM1 7h2v1h-2z";

/** Me, sitting cross-legged: swoopy hair, round blue glasses, half-closed eyes, smirk, turtleneck. */
export const ME = [
  "............HHHH..............",
  "...........HHHHH..HHHH........",
  "..........HHhHHHHHHHHHH.......",
  "..........HhhHHHhhHHHHH.......",
  "..........HhHHHhhHHHHH........",
  "........HHHHHHHHHHHHHHH.......",
  ".......HHHHHHHHHHHHHHHH.......",
  ".......HHSSSHHHHHHSSSHH.......",
  ".......HHSSSSHHHHHHSSHH.......",
  ".......HSSSSSSHHHHSSSSH.......",
  ".......HSGGGGSSSSGGGGSH.......",
  "......SSGLLLLGSSGLLLLGSS......",
  "......SSGLLLLGGGGLLLLGSS......",
  "......SSGWWPPGSSGWWPPGSS......",
  "........SGGGGSNNSGGGGS........",
  "......HHSSSSSSNNSSSSSSHH......",
  "....HHHHSSSNSSSSSSSSSSHHHH....",
  "...HHHHHSSSSNNNNSSSSSSHHHHH...",
  "......HHSSSSSSSSSSSSSSHH......",
  ".....HHHSSSSSSSSSSSSSSHHH.....",
  "....HHHHttttttttttttttHHHH....",
  "........TTTTTTTTTTTTTT........",
  ".......tttttttttttttttt.......",
  ".....TTTTTTTTTTTTTTTTTTTT.....",
  "....TTTTTTTTTTTTTTTTTTTTTT....",
  "...TTTTTTTTTTTTTTTTTTTTTTTT...",
  "...TTTTDTTTTTTTTTTTTTTDTTT....",
  "...TTTTDTTTTTTTTTTTTTTD.......",
  "...TTTTDTTTTTTTTTTTTTTD.......",
  "...TTTTDTTTTTTTTTTTTTTD.......",
  "..JTTTTJJTTTTTTTTTTTTJJJJJ....",
  ".JJJSSSJJJJJJJJJJJJJJJJJJJJ...",
  "JJJJJJJJJJJjjjjjjjJJJJJJJJJJ..",
  ".KKKJJJJJJJJJJJJJJJJJJJKKKK...",
];
export const ME_INK = {
  H: "#3b3b40", h: "#6f6f79", S: "#ffb59a", L: "#ee9f82", G: "#2468c9", W: "#ffffff", P: "#2b2b30", N: "#d97a52",
  T: "#4c4c55", t: "#6b6b77", D: "#37373e", J: "#4a6fa5", j: "#3a5a8a", K: "#e8e2d6",
};

/** What a dog says, by the language it lives in. */
const BARKS = {
  ja: "ワン!", de: "Wau!", es: "¡Guau!", fr: "Ouaf!", it: "Bau!", pt: "Au au!", ko: "멍멍!", zh: "汪!", ru: "Гав!", uk: "Гав!",
  hi: "भौं!", nl: "Waf!", sv: "Voff!", el: "Γαβ!", en: "Woof!",
};

const frame = (c, title, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="a">
<title id="a">${title}</title>
<style>${FONT}.h{fill:${c.title};font-weight:600}.t{fill:${c.text}}.m{font-size:14px}.s{font-size:13px}.xs{font-size:11px}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<clipPath id="card"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="5"/></clipPath>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${c.bg}" stroke="${c.border}"/>
<g clip-path="url(#card)">${body}</g>
</svg>
`;

/** A strip of pixel grass along the bottom. lively = blades bounce like an equalizer. */
function grass(c, seed, tall, lively, greens = c.cells.slice(2)) {
  const random = rng(seed), out = [];
  for (let x = 4; x < W - 4; x += 7) {
    const h = Math.round((tall * (0.35 + 0.65 * random())) / 2) * 2, fill = greens[(random() * 3) | 0];
    const beat = lively ? ` style="animation-duration:${Math.round(380 + random() * 620)}ms;animation-delay:-${Math.round(random() * 900)}ms"` : "";
    out.push(`<rect x="${x}" y="${H - 8 - h}" width="4" height="${h + 8}" fill="${fill}"${beat}/>`);
  }
  return `<g${lively ? ' class="eq"' : ""}>${out.join("")}</g><rect y="${H - 9}" width="${W}" height="9" fill="${greens[0]}"/>`;
}

const noddy = (pose, x, y, flip = 1) =>
  `<g transform="translate(${x} ${y}) scale(${1.6 * flip} 1.6)" shape-rendering="crispEdges">${strip(pose, "dog")}</g>`;

const clip = (text, width) => (text.length > width ? text.slice(0, width - 1).trimEnd() + "…" : text);

/** Splits a long title over two lines and trims what still does not fit. */
function lines(text, width) {
  const out = [""];
  for (const word of text.split(/\s+/)) {
    const line = out.at(-1);
    if ((line + " " + word).trim().length <= width || !line) out[out.length - 1] = (line + " " + word).trim();
    else if (out.length < 2) out.push(word);
    else { out[1] += " " + word; }
  }
  return out.map((l) => clip(l, width));
}

/** song: { title, artist, cover (data URI), playing } or null when there is nothing to show. */
export function radioCard(song, theme) {
  const c = THEMES[theme], awake = song !== null;
  const css = [stripCss(awake ? "pant" : "sleep")];
  if (awake) css.push(
    ".eq rect{transform-box:fill-box;transform-origin:bottom;animation:eq .8s ease-in-out infinite alternate}@keyframes eq{from{transform:scaleY(.4)}to{transform:scaleY(1)}}",
    ".note{opacity:0;animation:note 3.6s ease-out infinite}@keyframes note{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(14px,-46px)}}",
    ".radio{transform-box:fill-box;transform-origin:bottom;animation:thump .45s ease-in-out infinite alternate}@keyframes thump{to{transform:scale(1.05,.95)}}",
  );
  const text = awake ? lines(song.title, 28) : ["Quiet for now"];
  const notes = [[322, 0], [344, 1.2], [330, 2.4]].map(([x, s]) => `<g transform="translate(${x} 142)"><path class="note" style="animation-delay:-${s}s" d="${NOTE}" fill="${c.line}" stroke="${c.line}" stroke-width=".3" transform-origin="0 0"/></g>`).join("");
  const cover = awake
    ? `<image href="${song.cover}" x="23" y="49" width="78" height="78" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect x="23" y="49" width="78" height="78" fill="${c.cells[0]}"/><path transform="translate(48 70) scale(4.4)" d="${NOTE}" fill="${c.text}" opacity=".5"/>`;
  return frame(c, awake ? `Listening to ${escape(song.title)} by ${escape(song.artist)}` : "No music right now", css.join("\n"), `
<text x="20" y="31" class="h m">Noddy's radio</text><text x="${W - 20}" y="31" class="t xs" text-anchor="end">${awake ? (song.playing ? "playing now on Spotify" : "last played on Spotify") : "off"}</text>
${cover}<rect x="21.5" y="47.5" width="81" height="81" rx="3" fill="none" stroke="${c.fence}" stroke-width="5"/>
${text.map((l, i) => `<text x="122" y="${68 + i * 20}" class="h" font-size="16">${escape(l)}</text>`).join("")}
<text x="122" y="${68 + text.length * 20}" class="t s">${awake ? escape(clip(song.artist, 34)) : "He naps until the music is back"}</text>
${grass(c, 5, awake ? 34 : 14, awake)}
${awake ? notes : ""}
<g transform="translate(300 ${H - 12 - 10 * 2.6})"><g class="radio"><g transform="scale(2.6)" shape-rendering="crispEdges">${pixels(RADIO)}</g></g></g>
${noddy(awake ? "pant" : "sleep", 262, H - 10)}`);
}

const SPOTIFY = { dark: ["#168d40", "#1db954", "#1ed760"], light: ["#1db954", "#168d40", "#1ed760"] };

/** The same song data as radioCard, on a turntable: the cover is printed on the record. */
export function recordCard(song, theme) {
  const c = THEMES[theme], on = song !== null, x = 68, y = 97, r = 45;
  const css = [stripCss(on ? "pant" : "sleep")];
  if (on) css.push(
    ".eq rect{transform-box:fill-box;transform-origin:bottom;animation:eq .8s ease-in-out infinite alternate}@keyframes eq{from{transform:scaleY(.4)}to{transform:scaleY(1)}}",
    ".note{opacity:0;animation:note 3.6s ease-out infinite}@keyframes note{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(14px,-40px)}}",
    `.disc{transform-origin:${x}px ${y}px;animation:spin 5s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`,
    ".arm{transform-origin:126px 62px;animation:arm 2.5s ease-in-out infinite alternate}@keyframes arm{to{transform:rotate(1.6deg)}}",
  );
  const text = on ? lines(song.title, 26) : ["Quiet for now"];
  const ring = (radius, o) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="#000" stroke-opacity="${o}"/>`;
  const record = `<g class="disc"><circle cx="${x}" cy="${y}" r="${r}" fill="#141414"/>
${on ? `<clipPath id="disc"><circle cx="${x}" cy="${y}" r="${r - 5}"/></clipPath><image href="${song.cover}" x="${x - r + 5}" y="${y - r + 5}" width="${2 * r - 10}" height="${2 * r - 10}" preserveAspectRatio="xMidYMid slice" clip-path="url(#disc)"/>` : `<circle cx="${x}" cy="${y}" r="15" fill="${SPOTIFY.dark[1]}"/>`}
${on ? [36, 31, 26, 21, 16].map((v) => ring(v, 0.22)).join("") : [40, 35, 30, 25, 20].map((v) => `<circle cx="${x}" cy="${y}" r="${v}" fill="none" stroke="#2e2e2e"/>`).join("")}</g>
<path d="M${x} ${y}L${x - 30} ${y - 34}A${r} ${r} 0 0 1 ${x - 12} ${y - 43.4}z" fill="#fff" opacity=".13"/>
<circle cx="${x}" cy="${y}" r="5" fill="#141414"/><circle cx="${x}" cy="${y}" r="2" fill="#d9d9d9"/>`;
  const arm = `<g class="arm"><g${on ? "" : ' transform="rotate(-14 126 62)"'}><path d="M126 62V104L103 122" fill="none" stroke="#5b3a21" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path d="M126 62V104L103 122" fill="none" stroke="#e8e2d6" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M107 114l-9 7l5 6l9 -7z" fill="#26130f"/></g></g><circle cx="126" cy="62" r="7" fill="#5b3a21"/><circle cx="126" cy="62" r="3.5" fill="#e8e2d6"/>`;
  const notes = on ? [[334, 0], [352, 1.2], [342, 2.4]].map(([nx, s]) => `<g transform="translate(${nx} 152)"><path class="note" style="animation-delay:-${s}s" d="${NOTE}" fill="${SPOTIFY.dark[1]}" stroke="${SPOTIFY.dark[1]}" stroke-width=".3"/></g>`).join("") : "";
  return frame(c, on ? `Listening to ${escape(song.title)} by ${escape(song.artist)} on Spotify` : "No music right now", css.join("\n"), `
<text x="20" y="31" class="h m">Noddy's record player</text><text x="${W - 20}" y="31" class="t xs" text-anchor="end">${on ? (song.playing ? "playing now on Spotify" : "last played on Spotify") : "off"}</text>
<rect x="18" y="46" width="122" height="102" rx="6" fill="#b98350" stroke="#5b3a21" stroke-width="3"/><path d="M20 72h118M20 98h118M20 124h118" stroke="#a37243" stroke-width="1.5"/>
<circle cx="${x}" cy="${y}" r="${r + 3}" fill="#5b3a21"/>${record}${arm}
<circle cx="129" cy="138" r="3.5" fill="${on ? SPOTIFY.dark[2] : "#5b3a21"}"/>
${text.map((l, i) => `<text x="156" y="${72 + i * 20}" class="h" font-size="16">${escape(l)}</text>`).join("")}
<text x="156" y="${72 + text.length * 20}" class="t s">${on ? escape(clip(song.artist, 32)) : "He naps until the music is back"}</text>
${grass(c, 5, on ? 32 : 14, on, SPOTIFY[theme])}
${notes}${noddy(on ? "pant" : "sleep", 304, H - 10)}`);
}

const short = (xp) => (xp >= 1000 ? `${+(xp / 1000).toFixed(1)}K` : String(xp));

/** duo: { streak, xp, courses: [{ title, code, xp }] } */
export function campfireCard(duo, theme) {
  const c = THEMES[theme], courses = [...duo.courses].sort((a, b) => b.xp - a.xp).slice(0, 3), turn = 2.6;
  const barks = courses.length ? courses.map((k) => BARKS[k.code] ?? "Woof!") : ["Woof!"];
  const all = +(turn * barks.length).toFixed(1), slice = 100 / barks.length;
  const css = [
    `@keyframes say{0%{opacity:0}2%,${(slice * 0.75).toFixed(1)}%{opacity:1}${(slice * 0.8).toFixed(1)}%,100%{opacity:0}}.say{opacity:0;animation:say ${all}s linear infinite}.say.first{opacity:1}`,
    `@keyframes fl{0%{opacity:1}33.3%,100%{opacity:0}}.fl{opacity:0;animation:fl .54s step-end infinite}.fl:first-child{opacity:1}`,
    `@keyframes glow{to{opacity:.55}}.glow{animation:glow 1.3s ease-in-out infinite alternate}`,
    `@keyframes spark{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(8px,-50px)}}.spark{opacity:0;animation:spark 2.8s ease-out infinite}`,
    `.f-sit{animation:f-sit ${(SPRITES.sit.frames / SPRITES.sit.fps).toFixed(2)}s steps(${SPRITES.sit.frames}) infinite}@keyframes f-sit{to{transform:translateX(-${SPRITES.sit.w * SPRITES.sit.frames}px)}}`,
    `@keyframes pet{0%,100%{transform:translate(0,0)}25%{transform:translate(1px,-1px)}50%{transform:translate(1px,0)}75%{transform:translate(0,1px)}}.pet{animation:pet 1.6s step-end infinite}`,
    `@keyframes blink{0%,93%{opacity:0}94%,97%{opacity:1}98%,100%{opacity:0}}.blink{opacity:0;animation:blink 4.7s step-end infinite}`,
    `@keyframes star{to{opacity:.15}}.star{animation:star 2.2s ease-in-out infinite alternate}`,
  ];
  const ground = H - 11, fire = 218;
  const random = rng(11);
  const stars = theme === "dark" ? Array.from({ length: 11 }, () => `<rect class="star" style="animation-delay:-${(random() * 4).toFixed(1)}s" x="${Math.round(192 + random() * 92)}" y="${Math.round(14 + random() * 70)}" width="2" height="2" fill="${c.title}" opacity=".7"/>`).join("") : "";

  // One log on the pile for every 100 days.
  const logs = [], count = Math.min(15, Math.floor(duo.streak / 100));
  let wide = 1;
  while ((wide * (wide + 1)) / 2 < count) wide++;
  for (let row = 0, left = count; left > 0; row++) {
    for (let i = 0; i < wide - row && left > 0; i++, left--) {
      const x = 254 + i * 13 + row * 6.5, y = ground - 6 - row * 11;
      logs.push(`<circle cx="${x}" cy="${y}" r="6" fill="#b98350" stroke="#5b3a21" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2" fill="none" stroke="#7d5631" stroke-width="1.2"/>`);
    }
  }
  const signs = courses.map((k, i) => {
    const y = 28 + i * 29;
    return `<g transform="rotate(${[-2, 1.6, -1][i]} 344 ${y + 11})"><path d="M298 ${y}h86l9 11l-9 11h-86z" fill="#c99561" stroke="#5b3a21" stroke-width="2" stroke-linejoin="round"/><text x="304" y="${y + 15}" font-size="11" font-weight="600" fill="#3a2212">${escape(k.title)}</text><text x="383" y="${y + 15}" font-size="11" fill="#3a2212" text-anchor="end">${short(k.xp)}</text></g>`;
  }).join("");
  const bubbles = barks.map((bark, i) => `<g transform="translate(8 -3)"><g class="say${i ? "" : " first"}" style="animation-delay:${(i * turn).toFixed(1)}s"><path d="M126 116h54a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7h-14l-5 6l-3-6h-32a7 7 0 0 1-7-7v-10a7 7 0 0 1 7-7z" fill="${c.bg}" stroke="${c.text}" stroke-width="1.5"/><text x="153" y="133" class="h s" text-anchor="middle">${escape(bark)}</text></g></g>`).join("");

  return frame(c, `${duo.streak} day Duolingo streak, ${duo.xp} XP`, css.join("\n"), `
<defs><radialGradient id="warm"><stop offset="0" stop-color="#f8a334" stop-opacity=".55"/><stop offset="1" stop-color="#f8a334" stop-opacity="0"/></radialGradient></defs>
${stars}
<ellipse class="glow" cx="${fire}" cy="${ground - 14}" rx="120" ry="66" fill="url(#warm)"/>
<text x="20" y="31" class="h m">Keeping the fire going</text>
<text x="19" y="80"><tspan class="h" font-size="42">${duo.streak.toLocaleString("en-US")}</tspan><tspan class="t m" dx="8">day streak</tspan></text>
<text x="20" y="102" class="t s">${duo.xp.toLocaleString("en-US")} XP on Duolingo</text>
<rect x="340" y="22" width="8" height="${ground - 20}" fill="#7d5631" stroke="#5b3a21" stroke-width="2"/>${signs}
${grass(c, 9, 12, false)}
${logs.join("")}
<g transform="translate(${fire - 19} ${ground - 4})"><path d="M0 0l38 -7M0 -7l38 7" stroke="#5b3a21" stroke-width="7" stroke-linecap="round"/><path d="M0 0l38 -7M0 -7l38 7" stroke="#8f6239" stroke-width="3.5" stroke-linecap="round"/></g>
<g transform="translate(${fire - 5.5 * 3.2} ${ground - 6 - 12 * 3.2}) scale(3.2)" shape-rendering="crispEdges">${FLAMES.map((f, i) => `<g class="fl" style="animation-delay:-${(0.54 - i * 0.18).toFixed(2)}s">${pixels(f)}</g>`).join("")}</g>
${[[-6, 0], [5, 1], [0, 1.9]].map(([x, s]) => `<g transform="translate(${fire + x} ${ground - 44})"><rect class="spark" style="animation-delay:-${s}s" width="3" height="3" fill="#f8a334"/></g>`).join("")}
<g transform="translate(82 ${H - 9 - ME.length * 1.6}) scale(1.6)" shape-rendering="crispEdges">${pixels(ME, ME_INK)}<path class="blink" d="M9 13h4v1h-4zM17 13h4v1h-4z" fill="${ME_INK.L}"/></g>
${noddy("sit", 151, H - 9)}
<g transform="translate(122 ${H - 24}) scale(1.6)" shape-rendering="crispEdges"><g class="pet"><path d="M-3 -1h5v-1h4v-1h5v4h-4v1h-4v1h-6z" fill="${ME_INK.T}"/><path d="M-3 -1h5v-1h4v-1h5v1h-4v1h-4v1h-6z" fill="${ME_INK.t}"/><path d="M11 -4h3v1h1v3h-1v1h-3z" fill="${ME_INK.S}"/></g></g>
${bubbles}`);
}
