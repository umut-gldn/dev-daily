import { NEWS_CONFIG } from "./config.js";
import { fetchFeed } from "./feeds.js";
import { fetchReleases } from "./githubReleases.js";
import { fetchHackerNewsStories } from "./hackerNews.js";

// One broken source must not stop the others
export const collectNews = async (now = new Date()) => {
  const sources = [
    ...NEWS_CONFIG.feeds.map((feed) => ({ id: feed.id, load: () => fetchFeed(feed) })),
    ...NEWS_CONFIG.releases.map((project) => ({ id: project.id, load: () => fetchReleases(project) })),
    { id: "hackernews", load: () => fetchHackerNewsStories(now) },
  ];

  const results = await Promise.allSettled(sources.map((source) => source.load()));

  const items = [];
  const failedSources = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      items.push(...result.value);
    } else {
      failedSources.push(sources[index].id);
      console.error(`News source ${sources[index].id} failed: ${result.reason?.message}`);
    }
  });

  if (items.length === 0) throw new Error("No news source returned any item");
  return { items, failedSources };
};
