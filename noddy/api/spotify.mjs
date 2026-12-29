import { recordCard } from "../cards.mjs";
import { spotify } from "../sources.mjs";

const UID = "27r1tdbrfrp89vga3eaz7l2bs";

export default async function handler(req, res) {
  const theme = new URL(req.url, "http://x").searchParams.get("theme") === "light" ? "light" : "dark";
  let song = null;
  try { song = await spotify(UID); } catch (e) { console.error(e.message); } // Noddy naps if Spotify cannot be reached
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=60, stale-while-revalidate=600");
  res.end(recordCard(song, theme));
}
