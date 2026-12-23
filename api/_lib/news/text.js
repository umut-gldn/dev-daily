import { createHash } from "node:crypto";
import { decodeHTML } from "entities";

export const htmlToText = (html) =>
  decodeHTML(
    String(html || "")
      .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/?[a-z][^>]*>/gi, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

// Returns null for anything that is not a plain web link (feeds are untrusted input)
export const normalizeUrl = (value) => {
  try {
    const url = new URL(String(value || "").trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith("utm_")) url.searchParams.delete(key);
    }
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
};

export const createNewsId = (url) => createHash("sha256").update(url).digest("hex").slice(0, 12);

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Whole word match, so "ai" does not match "email" and "java" does not match "JavaScript"
export const containsKeyword = (text, keyword) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(keyword)}(?![\\p{L}\\p{N}])`, "iu").test(text);
