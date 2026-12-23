import { NEWS_CONFIG } from "./config.js";
import { createNewsId, normalizeUrl } from "./text.js";

const CVE_PATTERN = /\bCVE-\d{4}-\d+\b/i;
const SECURITY_FIX_PATTERN = /\bsecurity (release|update|fix|fixes)\b/i;
const VERSION_PATTERN = /\d+\.\d+/;
const ROUNDUP_PATTERN = /^this week in\b|\broundup\b/i;

// A security update is a released version with fixes; statements about security are ordinary news
const isSecurityUpdate = (title, text) =>
  CVE_PATTERN.test(title) ||
  (VERSION_PATTERN.test(title) && (CVE_PATTERN.test(text) || SECURITY_FIX_PATTERN.test(`${title} ${text}`)));

// Common shape for every source; returns null when the item cannot be shown
export const createNewsItem = ({ source, sourceLabel, isOfficial, category, title, url, text, tags, publishedAt, points }) => {
  const cleanUrl = normalizeUrl(url);
  const date = new Date(publishedAt);
  if (!title || !cleanUrl || Number.isNaN(date.getTime())) return null;

  const cleanText = String(text || "").slice(0, NEWS_CONFIG.limits.textMaxLength);
  const isRoundup = ROUNDUP_PATTERN.test(title);
  return {
    id: createNewsId(cleanUrl),
    source,
    sourceLabel,
    isOfficial: Boolean(isOfficial),
    category: category ?? null,
    title,
    url: cleanUrl,
    text: cleanText,
    tags: tags || [],
    publishedAt: date.toISOString(),
    points: points ?? null,
    isRoundup,
    // Only official sources can raise a security alert, a blog post about a CVE is not one
    isSecurity: Boolean(isOfficial) && !isRoundup && isSecurityUpdate(title, cleanText),
  };
};
