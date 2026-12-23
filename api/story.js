import { fetchWithRetry } from "./_lib/http.js";
import { getDay } from "./_lib/news/day.js";
import { buildStoryHtml } from "./_lib/news/storyHtml.js";
import { getSiteUrl } from "./_lib/siteUrl.js";

let template;

// The built page is a static file of the same deployment, it is read once per instance
const getTemplate = async (siteUrl) => {
  template ??= await fetchWithRetry(`${siteUrl}/index.html`, { responseType: "text" });
  return template;
};

const findStory = async (date, id) => {
  try {
    const day = await getDay(String(date));
    const item = day?.digest.top.find((story) => story.id === id && story.content);
    return { status: item ? 200 : 404, day, item };
  } catch (error) {
    console.error(`Story could not be read: ${error.message}`);
    return { status: 500 };
  }
};

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const siteUrl = getSiteUrl(req);
  try {
    const page = await getTemplate(siteUrl);
    const { status, day, item } = await findStory(req.query.date, req.query.id);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    // Without a story the plain page is sent, the site shows its own message there
    if (status !== 200) return res.status(status).send(page);

    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).send(buildStoryHtml(page, { day, item, siteUrl }));
  } catch (error) {
    console.error(`Story page could not be built: ${error.message}`);
    return res.status(500).send("Sayfa şu an açılamıyor, biraz sonra tekrar dene.");
  }
}
