import { getDigest, listDates } from "./_lib/news/digestStore.js";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Without a date it returns the latest day
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const requested = req.query.date;
  if (requested !== undefined && !DATE_PATTERN.test(requested)) {
    return res.status(400).json({ ok: false, error: "Invalid date" });
  }

  try {
    const dates = await listDates(); // newest first
    const date = requested ?? dates[0];
    const index = dates.indexOf(date);
    const digest = index === -1 ? null : await getDigest(date);
    if (!digest) return res.status(404).json({ ok: false, error: "Not found" });

    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).json({
      ok: true,
      digest,
      previousDate: dates[index + 1] ?? null,
      nextDate: dates[index - 1] ?? null,
    });
  } catch (error) {
    console.error(`Digest could not be read: ${error.message}`);
    return res.status(500).json({ ok: false, error: "Digest could not be read" });
  }
}
