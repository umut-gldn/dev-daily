import { NEWS_CONFIG } from "./config.js";
import { containsKeyword } from "./text.js";

const { categoryKeywords, excludedKeywords } = NEWS_CONFIG;

const WEIGHTS = { title: 3, tags: 2, text: 1 };

const scoreCategory = (item, keywords) => {
  const tags = item.tags.join(" | ");
  return keywords.reduce((total, keyword) => {
    if (containsKeyword(item.title, keyword)) return total + WEIGHTS.title;
    if (containsKeyword(tags, keyword)) return total + WEIGHTS.tags;
    if (containsKeyword(item.text, keyword)) return total + WEIGHTS.text;
    return total;
  }, 0);
};

// Returns null when the item is not about backend development
export const classifyItem = (item) => {
  if (item.category) return item.category;

  const headline = `${item.title} | ${item.tags.join(" | ")}`;
  if (excludedKeywords.some((keyword) => containsKeyword(headline, keyword))) return null;

  let bestCategory = null;
  let bestScore = 1; // a single mention in the text is not enough
  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    const score = scoreCategory(item, keywords);
    if (score > bestScore) {
      bestCategory = category;
      bestScore = score;
    }
  }
  return bestCategory;
};
