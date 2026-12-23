import { escapeUTF8 as escape } from "entities";
import { getDigest, listDates } from "./_lib/news/digestStore.js";
import { getSiteUrl } from "./_lib/siteUrl.js";

const SITEMAP_DAYS = 60;

const buildUrl = (location, date) => `  <url><loc>${escape(location)}</loc><lastmod>${date}</lastmod></url>`;

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const siteUrl = getSiteUrl(req);
    const dates = (await listDates()).slice(0, SITEMAP_DAYS);
    const digests = (await Promise.all(dates.map(getDigest))).filter(Boolean);
    const stories = digests.flatMap((digest) =>
      digest.top.filter((item) => item.content).map((item) => buildUrl(`${siteUrl}/haber/${digest.date}/${item.id}`, digest.date))
    );
    const pages = dates[0] ? [buildUrl(`${siteUrl}/`, dates[0]), buildUrl(`${siteUrl}/sorular`, dates[0])] : [];

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages, ...stories].join("\n")}
</urlset>`);
  } catch (error) {
    console.error(`Sitemap could not be built: ${error.message}`);
    return res.status(500).json({ ok: false, error: "Sitemap could not be built" });
  }
}
