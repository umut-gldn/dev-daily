import { fetchWithRetry } from "../http.js";
import { NEWS_CONFIG } from "./config.js";
import { createNewsItem } from "./newsItem.js";
import { containsKeyword } from "./text.js";

const { searchUrl, queries, minPoints, hitsPerQuery } = NEWS_CONFIG.hackerNews;

// The search also matches comments and similar words, so the title must contain the query itself
export const parseHits = (hits, query) =>
  hits
    .filter((hit) => hit.points >= minPoints && containsKeyword(hit.title || "", query))
    .map((hit) => createNewsItem({
      source: "hackernews",
      sourceLabel: "Hacker News",
      title: hit.title,
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      publishedAt: hit.created_at,
      points: hit.points,
    }))
    .filter(Boolean);

const searchStories = async (query, now) => {
  const since = Math.floor(now.getTime() / 1000) - NEWS_CONFIG.limits.maxAgeDays * 24 * 60 * 60;
  const params = new URLSearchParams({
    query,
    tags: "story",
    numericFilters: `points>=${minPoints},created_at_i>${since}`,
    hitsPerPage: String(hitsPerQuery),
  });
  const data = await fetchWithRetry(`${searchUrl}?${params}`);
  return parseHits(data?.hits || [], query);
};

export const fetchHackerNewsStories = async (now) => {
  const results = await Promise.all(queries.map((query) => searchStories(query, now)));
  return results.flat();
};
