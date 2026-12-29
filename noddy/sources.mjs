/** Where the cards get their data. Both sources are public and need no keys. */

const get = async (url) => {
  const response = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; noddy-cards)" }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response.text();
};

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (t) => t.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) =>
  dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : NAMED[name] ?? all).trim();

/** Reads the song out of a spotify-github-profile card. Returns null if there is no song in it. */
export function songFrom(svg) {
  const field = (name) => decode(new RegExp(`class=["']${name}["'][^>]*>([^<]*)<`).exec(svg)?.[1] ?? "");
  const title = field("song"), artist = field("artist");
  const images = [...svg.matchAll(/data:image\/[a-z+]+;base64,\s*([A-Za-z0-9+/=]+)/g)];
  const bytes = images.at(-1)?.[1]; // the first image is the logo, the last is the cover
  if (!title || !artist || images.length < 2) return null;
  const type = bytes.startsWith("iVBOR") ? "png" : bytes.startsWith("UklGR") ? "webp" : "jpeg";
  return { title, artist, playing: /now playing/i.test(field("playing")), cover: `data:image/${type};base64,${bytes}` };
}

export const spotify = async (uid) =>
  songFrom(await get(`https://spotify-github-profile.kittinanx.com/api/view?uid=${encodeURIComponent(uid)}&cover_image=true&theme=default&show_offline=false`));

export async function duolingo(username) {
  const user = JSON.parse(await get(`https://www.duolingo.com/2017-06-30/users?username=${encodeURIComponent(username)}`)).users?.[0];
  if (!user) throw new Error("no such Duolingo user");
  return { streak: user.streak ?? 0, xp: user.totalXp ?? 0, courses: user.courses.map((c) => ({ title: c.title, code: c.learningLanguage, xp: c.xp })) };
}
