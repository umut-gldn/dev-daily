import { createAiClient } from "./aiClient.js";
import { collectNews } from "./collect.js";
import { getDigest, listFeaturedIds, listQuestions, lockGeneration, saveDigest, saveQuestion, toDateKey, unlockGeneration } from "./digestStore.js";
import { writeQuestion } from "./question.js";
import { selectNews } from "./select.js";
import { summarizeDay, summarizeStory } from "./summarize.js";

const toPublicItem = ({ id, category, sourceLabel, url, publishedAt, points, isSecurity, title }) =>
  ({ id, category, sourceLabel, url, publishedAt, points, isSecurity, title });

const countTexts = (digest) =>
  digest.top.filter((item) => item.content).length + (digest.overview ? 1 : 0) + (digest.question ? 1 : 0);

const isComplete = (digest) => countTexts(digest) === digest.top.length + 2;

const hasSameItems = (first, second) => first.map((item) => item.id).join() === second.map((item) => item.id).join();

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
  // Titles in the overview are matched by position, so it is kept only when the list is the same
  const keepsOverview = existing?.overview && hasSameItems(existing.others, others);
  const overview = keepsOverview ? existing.overview : await summarizeDay(ai, stories, others);

  const earlierQuestions = (await listQuestions()).filter((question) => question.date !== date);
  const { storyId } = existing?.question || {};
  const keepsQuestion = existing?.question && (!storyId || top.some((item) => item.id === storyId));
  const question = keepsQuestion ? existing.question : await writeQuestion(ai, top, earlierQuestions);

  return { date, generatedAt: new Date().toISOString(), failedSources, overview, question, top, others };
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
    if (digest.question) await saveQuestion(date, digest.question);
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
