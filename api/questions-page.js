import { getQuestionArchive } from "./_lib/news/questionArchive.js";
import { buildQuestionsHtml } from "./_lib/news/questionsHtml.js";
import { getTemplate } from "./_lib/pageTemplate.js";
import { getSiteUrl } from "./_lib/siteUrl.js";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const siteUrl = getSiteUrl(req);
  try {
    const [page, questions] = await Promise.all([getTemplate(siteUrl), getQuestionArchive()]);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).send(buildQuestionsHtml(page, { questions, siteUrl }));
  } catch (error) {
    console.error(`Questions page could not be built: ${error.message}`);
    return res.status(500).send("Sayfa şu an açılamıyor, biraz sonra tekrar dene.");
  }
}
