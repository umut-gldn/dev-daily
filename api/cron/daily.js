import { timingSafeEqual } from "node:crypto";
import { generateDailyDigest } from "../_lib/news/generate.js";
import { isStorageConfigured } from "../_lib/storage.js";

const isAuthorized = (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(req.headers.authorization || "");
  return expected.length === received.length && timingSafeEqual(expected, received);
};

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  if (!isAuthorized(req)) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  if (process.env.VERCEL && !isStorageConfigured()) {
    return res.status(500).json({ ok: false, error: "Redis is not configured" });
  }

  try {
    const result = await generateDailyDigest({ force: req.query.force === "1" });
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    console.error(`Daily digest failed: ${error.message}`);
    return res.status(500).json({ ok: false, error: error.message });
  }
}
