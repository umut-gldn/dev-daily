import { NEWS_CONFIG } from "./config.js";
import { classifyItem } from "./classify.js";

const { maxAgeDays, topCount, otherCount, maxPerCategory, minTopScore } = NEWS_CONFIG.limits;

const DAY_MS = 24 * 60 * 60 * 1000;

const ageInDays = (item, now) => (now.getTime() - new Date(item.publishedAt).getTime()) / DAY_MS;

const scoreItem = (item, now) => {
  let score = item.isOfficial ? 40 : 30;
  if (item.points !== null) score = 15 + Math.min(35, item.points / 8);
  score += 30 * (1 - Math.max(0, ageInDays(item, now)) / maxAgeDays);
  if (item.isSecurity) score += 50;
  if (item.isRoundup) score -= 40;
  if (/(?<![\w.])v?0\.\d+/.test(item.title)) score -= 30; // early 0.x releases of small tools
  return Math.round(score);
};

// "Spring Cloud 2026.0.1 (aka Paddington) released" and "Spring Cloud 2025.1.6 (aka Oakwood) released" are one story
const storyKey = (item) =>
  item.source + ":" + item.title
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\bv?\d+(\.\d+)+\b/g, " ")
    .replace(/\band\b/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const removeDuplicates = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const keys = [item.id, storyKey(item)];
    if (keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  });
};

const pickTop = (items) => {
  const candidates = items.filter((item) => item.score >= minTopScore);
  const picked = [];
  // First round takes one story per category, second round fills the empty places
  for (let round = 1; round <= maxPerCategory; round++) {
    for (const item of candidates) {
      if (picked.length === topCount) break;
      const sameCategory = picked.filter((p) => p.category === item.category).length;
      if (!picked.includes(item) && sameCategory < round) picked.push(item);
    }
  }
  return picked.sort((a, b) => b.score - a.score);
};

export const selectNews = (items, { now = new Date(), featuredIds = [] } = {}) => {
  const featured = new Set(featuredIds);

  const ranked = items
    .filter((item) => ageInDays(item, now) <= maxAgeDays && ageInDays(item, now) > -1 && !featured.has(item.id))
    .map((item) => ({ ...item, category: classifyItem(item) }))
    .filter((item) => item.category !== null)
    .map((item) => ({ ...item, score: scoreItem(item, now) }))
    .sort((a, b) => b.score - a.score || b.publishedAt.localeCompare(a.publishedAt));

  const unique = removeDuplicates(ranked);
  const top = pickTop(unique);
  const others = unique.filter((item) => !top.includes(item)).slice(0, otherCount);
  return { top, others };
};
