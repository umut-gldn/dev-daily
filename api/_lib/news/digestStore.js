import { acquireLock, getJson, releaseLock, setJson, updateJson } from "../storage.js";
import { NEWS_CONFIG } from "./config.js";

const { keepDays, keepQuestions, lockSeconds } = NEWS_CONFIG.storage;

const DATES_KEY = "news:dates";
const QUESTIONS_KEY = "news:questions";
const LOCK_KEY = "news:lock";
const DAY_SECONDS = 24 * 60 * 60;

const digestKey = (date) => `news:digest:${date}`;

// YYYY-MM-DD in Turkey time
export const toDateKey = (now) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: NEWS_CONFIG.timeZone }).format(now);

export const getDigest = (date) => getJson(digestKey(date));

export const listDates = async () => (await getJson(DATES_KEY)) || [];

export const saveDigest = async (digest) => {
  await setJson(digestKey(digest.date), digest, keepDays * DAY_SECONDS);
  await updateJson(DATES_KEY, (dates) =>
    [...new Set([digest.date, ...(dates || [])])].sort().reverse().slice(0, keepDays)
  );
};

// Stories that were already in a top five; old ones are dropped by age anyway
export const listFeaturedIds = async (today) => {
  const dates = (await listDates()).filter((date) => date !== today).slice(0, NEWS_CONFIG.limits.maxAgeDays);
  const digests = await Promise.all(dates.map(getDigest));
  return digests.flatMap((digest) => (digest?.top || []).map((item) => item.id));
};

// Newest first; one question per day
export const listQuestions = async () => (await getJson(QUESTIONS_KEY)) || [];

export const saveQuestion = (date, question) =>
  updateJson(QUESTIONS_KEY, (questions) =>
    [{ date, ...question }, ...(questions || []).filter((item) => item.date !== date)]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, keepQuestions)
  );

export const lockGeneration = () => acquireLock(LOCK_KEY, lockSeconds);
export const unlockGeneration = () => releaseLock(LOCK_KEY);
