import { getDigest, listDates } from "./_lib/news/digestStore.js";
import { buildRss } from "./_lib/news/rss.js";

const RSS_DAYS = 7;

// The production address comes from Vercel, so a request header cannot change the links
const getSiteUrl = (req) => {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return domain ? `https://${domain}` : `http://${req.headers.host}`;
};

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const dates = (await listDates()).slice(0, RSS_DAYS);
    const digests = (await Promise.all(dates.map(getDigest))).filter(Boolean);
    const xml = buildRss(digests, {
      siteUrl: getSiteUrl(req),
      lang: req.query.lang === "en" ? "en" : "tr",
    });
    res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).send(xml);
  } catch (error) {
    console.error(`RSS could not be built: ${error.message}`);
    return res.status(500).json({ ok: false, error: "RSS could not be built" });
  }
}
