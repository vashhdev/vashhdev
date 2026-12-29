import { campfireCard } from "../cards.mjs";
import { duolingo } from "../sources.mjs";

const USERNAME = "VashisthaP6";

export default async function handler(req, res) {
  const theme = new URL(req.url, "http://x").searchParams.get("theme") === "light" ? "light" : "dark";
  try {
    const card = campfireCard(await duolingo(USERNAME), theme);
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    // Keep serving the last good card for a week if Duolingo stops answering
    res.setHeader("Cache-Control", "public, max-age=1800, s-maxage=1800, stale-while-revalidate=604800, stale-if-error=604800");
    res.end(card);
  } catch (e) {
    console.error(e.message);
    res.statusCode = 502;
    res.setHeader("Cache-Control", "no-store");
    res.end("Duolingo did not answer");
  }
}
