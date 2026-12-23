import { getQuestionArchive } from "./_lib/news/questionArchive.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const questions = await getQuestionArchive();
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).json({ ok: true, questions });
  } catch (error) {
    console.error(`Questions could not be read: ${error.message}`);
    return res.status(500).json({ ok: false, error: "Questions could not be read" });
  }
}
