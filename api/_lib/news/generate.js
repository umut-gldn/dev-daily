import { createAiClient } from "./aiClient.js";
import { collectNews } from "./collect.js";
import { getDigest, listFeaturedIds, lockGeneration, saveDigest, toDateKey, unlockGeneration } from "./digestStore.js";
import { selectNews } from "./select.js";
import { summarizeDay, summarizeStory } from "./summarize.js";

const toPublicItem = ({ id, category, sourceLabel, url, publishedAt, points, isSecurity, title }) =>
  ({ id, category, sourceLabel, url, publishedAt, points, isSecurity, title });

const countTexts = (digest) => digest.top.filter((item) => item.content).length + (digest.overview ? 1 : 0);

const isComplete = (digest) => countTexts(digest) === digest.top.length + 1;

const buildDigest = async (date, now, existing, ai) => {
  const { items, failedSources } = await collectNews(now);
  const selection = selectNews(items, { now, featuredIds: await listFeaturedIds(date) });
  if (selection.top.length === 0) throw new Error("No story is good enough for today");

  // A second run of the day keeps the texts the first one already wrote
  const written = new Map((existing?.top || []).map((item) => [item.id, item.content]));

  const top = [];
  for (const item of selection.top) {
    const content = written.get(item.id) || (await summarizeStory(ai, item));
    top.push({ ...toPublicItem(item), content });
  }

  const others = selection.others.map(toPublicItem);
  const stories = top.map((item) => ({
    title: item.content?.en.title || item.title,
    summary: item.content?.en.summary || "",
  }));
  const overview = await summarizeDay(ai, stories, others);

  return { date, generatedAt: new Date().toISOString(), failedSources, overview, top, others };
};

export const generateDailyDigest = async ({ now = new Date(), force = false, ai = createAiClient() } = {}) => {
  const date = toDateKey(now);
  if (!(await lockGeneration())) return { status: "running", date };

  try {
    const existing = await getDigest(date);
    if (existing && isComplete(existing) && !force) return { status: "exists", date };

    const digest = await buildDigest(date, now, force ? null : existing, ai);
    if (existing && countTexts(digest) < countTexts(existing)) return { status: "kept", date };

    await saveDigest(digest);
    return {
      status: isComplete(digest) ? "created" : "partial",
      date,
      stories: digest.top.length,
      written: digest.top.filter((item) => item.content).length,
      failedSources: digest.failedSources,
    };
  } finally {
    await unlockGeneration();
  }
};
